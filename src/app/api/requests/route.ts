import { NextResponse } from "next/server";
import { createHash, randomUUID } from "node:crypto";
import { db, sameOrigin } from "@/lib/server";
import { requestSchema } from "@/lib/validation";
import {
  limitedBody,
  IntakeError,
  rateKey,
  safeLog,
  scanProvider,
  verifyCaptcha,
} from "@/lib/intake-safety";
export const runtime = "nodejs";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return NextResponse.json(
      { error: "Request origin not allowed." },
      { status: 403 },
    );
  if (Number(request.headers.get("content-length")) > 6 * 1024 * 1024)
    return NextResponse.json(
      { error: "Request is too large." },
      { status: 413 },
    );
  const client = db();
  if (!client)
    return NextResponse.json(
      {
        error:
          "Online intake is not configured. Please call 610-775-2876. No request has been saved.",
      },
      { status: 503 },
    );
  let upload: string | undefined;
  let committed = false;
  try {
    const secret = process.env.RATE_LIMIT_HMAC_SECRET;
    if (!secret)
      throw new IntakeError(
        503,
        "Secure intake rate limiting is awaiting setup. No request has been saved.",
      );
    const { data: allowed, error: limitError } = await client.rpc(
      "take_rate_limit",
      { p_key: rateKey(request, secret), p_limit: 10, p_seconds: 600 },
    );
    if (limitError)
      throw new IntakeError(
        503,
        "Intake protection is unavailable. Please try again later.",
      );
    if (!allowed)
      throw new IntakeError(
        429,
        "Too many requests. Please wait ten minutes or call the team.",
      );
    const bytesIn = await limitedBody(request, 6 * 1024 * 1024);
    const data = await new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": request.headers.get("content-type") || "" },
      body: bytesIn,
    }).formData();
    if (!(await verifyCaptcha(String(data.get("cf-turnstile-response") || ""))))
      throw new IntakeError(
        400,
        "Please complete the spam-protection check and try again.",
      );
    const parsed = requestSchema.safeParse(
      JSON.parse(String(data.get("payload") || "{}")),
    );
    if (!parsed.success)
      return NextResponse.json(
        { error: parsed.error.issues.map((i) => i.message).join(" ") },
        { status: 400 },
      );
    const payload = parsed.data;
    const file = data.get("document");
    let bytes: Buffer | undefined;
    if (file instanceof File && file.size) {
      if (file.size > 5 * 1024 * 1024)
        return NextResponse.json(
          { error: "Vaccination file must be 5 MB or smaller." },
          { status: 400 },
        );
      bytes = Buffer.from(await file.arrayBuffer());
      const matches =
        (file.type === "application/pdf" &&
          bytes.subarray(0, 5).toString() === "%PDF-") ||
        (file.type === "image/jpeg" &&
          bytes[0] === 255 &&
          bytes[1] === 216 &&
          bytes[2] === 255) ||
        (file.type === "image/png" &&
          bytes
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
      if (!matches)
        return NextResponse.json(
          { error: "Use a valid PDF, JPEG, or PNG vaccination file." },
          { status: 400 },
        );
    }
    const hash = createHash("sha256")
      .update(JSON.stringify(payload))
      .update(bytes || "")
      .digest("hex");
    const { data: existing, error: readError } = await client
      .from("booking_requests")
      .select("id,payload_hash")
      .eq("idempotency_key", payload.idempotencyKey)
      .maybeSingle();
    if (readError) throw readError;
    if (existing)
      return existing.payload_hash === hash
        ? NextResponse.json({ receipt: existing.id, status: "Requested" })
        : NextResponse.json(
            {
              error:
                "This request changed after submission. Submit again to create a new request.",
            },
            { status: 409 },
          );
    if (bytes && file instanceof File) {
      upload = `quarantine/${randomUUID()}.${file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg"}`;
      const { error: ledgerError } = await client
        .from("upload_ledger")
        .insert({ path: upload });
      if (ledgerError) throw ledgerError;
      const { error } = await client.storage
        .from("vaccinations")
        .upload(upload, bytes, { contentType: file.type, upsert: false });
      if (error) throw error;
    }
    const { data: result, error } = await client.rpc("submit_request", {
      p_payload: payload,
      p_hash: hash,
      p_document: upload || null,
    });
    if (error) throw error;
    committed = true;
    if (result.duplicate && upload) {
      // A concurrent winner owns a different object; this attempt's object is orphaned.
      const { error: removeError } = await client.storage
        .from("vaccinations")
        .remove([upload]);
      if (removeError) safeLog("upload_cleanup", "storage_remove_failed");
      else
        await client
          .from("upload_ledger")
          .update({ status: "deleted", updated_at: new Date().toISOString() })
          .eq("path", upload)
          .eq("status", "uploading");
    } else if (upload && bytes && file instanceof File) {
      const scan = await scanProvider().scan(bytes, file.type);
      const { error: scanError } = await client
        .from("documents")
        .update({
          scan_status: scan.status,
          scan_provider: scan.provider,
          scanned_at:
            scan.status === "unconfigured" ? null : new Date().toISOString(),
        })
        .eq("storage_path", upload);
      if (scanError) safeLog("scan_record", "update_failed");
    }
    return NextResponse.json(
      { receipt: result.id, status: "Requested" },
      { status: result.duplicate ? 200 : 201 },
    );
  } catch (error) {
    if (upload && !committed) {
      // Never delete on ambiguous RPC response: the transaction may have committed.
      // The cleanup worker checks document references under a database row lock.
      safeLog("intake_upload", "cleanup_reconciliation_required");
    }
    if (error instanceof IntakeError)
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    safeLog(
      "intake_failed",
      error instanceof SyntaxError ? "invalid_payload" : "storage_or_database",
    );
    const conflict =
      error &&
      typeof error === "object" &&
      "message" in error &&
      String(error.message).includes("idempotency conflict");
    return NextResponse.json(
      {
        error: conflict
          ? "This submission key was already used with different details. Please submit again."
          : "We could not save your request. Please retry or call 610-775-2876.",
      },
      { status: conflict ? 409 : error instanceof SyntaxError ? 400 : 500 },
    );
  }
}
