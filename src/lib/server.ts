import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
export function db() {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export async function staff() {
  const client = db();
  if (!client) return null;
  const token = (await cookies()).get("cph_staff")?.value;
  if (!token) return null;
  const {
    data: { user },
    error,
  } = await client.auth.getUser(token);
  if (error || !user) return null;
  const { data: role } = await client
    .from("staff_members")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!role || !process.env.SUPABASE_ANON_KEY) return null;
  const authorized = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_ANON_KEY,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
  return { client: authorized, user, role: role.role };
}
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  return Boolean(
    origin &&
    origin ===
      (process.env.APP_ORIGIN ||
        `${new URL(request.url).protocol}//${request.headers.get("host") || new URL(request.url).host}`),
  );
}
