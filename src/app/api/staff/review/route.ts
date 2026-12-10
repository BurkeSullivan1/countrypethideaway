// Retained legacy form endpoint; new workspace uses /api/staff/workspace.
import { NextResponse } from "next/server";
import { sameOrigin, staff } from "@/lib/server";
import { limitedBody, IntakeError, safeLog } from "@/lib/intake-safety";
import { z } from "zod";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const session = await staff();
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const bytes = await limitedBody(request, 32768);
    const body = await new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": request.headers.get("content-type") || "" },
      body: bytes,
    }).formData();
    const parsed = z
      .object({
        id: z.uuid(),
        status: z.enum(["In review", "Declined", "Cancelled"]),
      })
      .safeParse(Object.fromEntries(body));
    if (!parsed.success)
      return NextResponse.json(
        { error: "Invalid review action" },
        { status: 400 },
      );
    const { error } = await session.client.rpc("review_request", {
      p_id: parsed.data.id,
      p_status: parsed.data.status,
    });
    if (error) {
      safeLog("staff_review", "database_rejected");
      return NextResponse.json(
        { error: "Review could not be saved. Refresh and try again." },
        { status: 409 },
      );
    }
    return NextResponse.redirect(new URL("/dashboard", request.url), 303);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof IntakeError ? e.message : "Invalid review action" },
      { status: e instanceof IntakeError ? e.status : 400 },
    );
  }
}
