import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
export async function database() {
  const db = new PGlite();
  await db.exec(
    `create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`,
  );
  for (const file of (await readdir("supabase/migrations"))
    .filter((x) => x.endsWith(".sql"))
    .sort())
    await db.exec(
      (await readFile("supabase/migrations/" + file, "utf8")).replace(
        "create extension if not exists pgcrypto;",
        "",
      ),
    );
  await db.exec(
    `grant usage on schema public,auth to anon,authenticated,service_role;grant select on all tables in schema public to anon,authenticated;grant all on all tables in schema public to service_role;`,
  );
  return db;
}
export const staffId = "11111111-1111-4111-8111-111111111111";
export const synthetic = {
  idempotencyKey: "e01f713c-3377-4aba-8f49-6d4bb342930a",
  name: "Synthetic Customer",
  email: "synthetic@example.test",
  phone: "5555550100",
  kind: "stay",
  customerType: "new",
  pets: [
    {
      name: "Synthetic Maple",
      species: "dog",
      breed: "Mix",
      age: "4",
      care: "Synthetic care",
    },
    {
      name: "Synthetic Fern",
      species: "dog",
      breed: "Mix",
      age: "2",
      care: "",
    },
  ],
  arrival: "2030-06-10",
  departure: "2030-06-12",
  arrivalWindow: "morning",
  departureWindow: "evening",
  accommodation: "standard",
  pool: false,
  grooming: false,
  emergencyName: "Synthetic Contact",
  emergencyPhone: "5555550101",
  vet: "Synthetic Vet",
  service: "",
  size: "",
  coat: "",
  policy: true,
  operationalEmail: false,
  marketingEmail: false,
  marketingSms: false,
  website: "",
};
