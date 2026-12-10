import { staff, db } from "@/lib/server";
import { NextResponse } from "next/server";
import { z } from "zod";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await staff();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success)
    return new Response("Not found", { status: 404 });
  const { data } = await session.client
    .from("documents")
    .select("storage_path,scan_status")
    .eq("id", id)
    .maybeSingle();
  if (!data) return new Response("Not found", { status: 404 });
  if (data.scan_status !== "clean")
    return NextResponse.json(
      {
        error:
          "Document is quarantined. A clean scan is required before download.",
        scan_status: data.scan_status,
      },
      { status: 423, headers: { "Cache-Control": "no-store" } },
    );
  const { data: link, error } = await db()!
    .storage.from("vaccinations")
    .createSignedUrl(data.storage_path, 60, { download: true });
  if (error || !link)
    return new Response("Document unavailable", { status: 503 });
  const response = NextResponse.redirect(link.signedUrl);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
