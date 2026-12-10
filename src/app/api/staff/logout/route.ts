import { NextResponse } from "next/server";
import { sameOrigin } from "@/lib/server";
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const response = NextResponse.redirect(
    new URL("/dashboard", request.url),
    303,
  );
  response.cookies.delete("cph_staff");
  return response;
}
