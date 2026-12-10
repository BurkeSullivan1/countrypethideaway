import { NextResponse } from "next/server";
import { db, sameOrigin } from "@/lib/server";
import {
  limitedBody,
  rateKey,
  IntakeError,
  safeLog,
} from "@/lib/intake-safety";
export async function POST(request: Request) {
  if (!sameOrigin(request))
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403 });
  const client = db();
  if (!client)
    return NextResponse.json(
      { error: "Staff authentication is awaiting Supabase setup." },
      { status: 503 },
    );
  try {
    const secret = process.env.RATE_LIMIT_HMAC_SECRET;
    if (!secret)
      throw new IntakeError(
        503,
        "Authentication protection is awaiting setup.",
      );
    const { data: allowed, error: limitError } = await client.rpc(
      "take_rate_limit",
      {
        p_key: "login:" + rateKey(request, secret),
        p_limit: 10,
        p_seconds: 600,
      },
    );
    if (limitError)
      throw new IntakeError(503, "Authentication protection unavailable.");
    if (!allowed)
      throw new IntakeError(
        429,
        "Too many sign-in attempts. Try again in ten minutes.",
      );
    const { email, password } = JSON.parse(
      (await limitedBody(request, 4096)).toString(),
    );
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      email.length > 254 ||
      password.length > 200
    )
      return NextResponse.json(
        { error: "Invalid credentials" },
        { status: 400 },
      );
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (error || !data.session)
      return NextResponse.json({ error: "Sign-in failed." }, { status: 401 });
    const { data: role } = await client
      .from("staff_members")
      .select("role")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (!role)
      return NextResponse.json(
        { error: "Staff access required." },
        { status: 403 },
      );
    const response = NextResponse.json({ ok: true });
    response.cookies.set("cph_staff", data.session.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: Math.min(data.session.expires_in, 3600),
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (e) {
    if (e instanceof IntakeError)
      return NextResponse.json({ error: e.message }, { status: e.status });
    safeLog("staff_login", "failed");
    return NextResponse.json(
      { error: "Sign-in could not be completed." },
      { status: 400 },
    );
  }
}
