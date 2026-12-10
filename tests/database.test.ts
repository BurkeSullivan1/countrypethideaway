import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
test("database intake is atomic and idempotent; RLS denies outsiders; approval is blocked", async () => {
  const db = new PGlite();
  await db.exec(
    `create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$; create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);`,
  );
  const sql = (
    await readFile("supabase/migrations/202612090001_foundation.sql", "utf8")
  ).replace("create extension if not exists pgcrypto;", "");
  await db.exec(sql);
  const payload = {
    idempotencyKey: "e01f713c-3377-4aba-8f49-6d4bb342930a",
    name: "Synthetic test",
    email: "synthetic@example.com",
    phone: "5555555555",
    kind: "stay",
    pets: [{ name: "Synthetic dog", species: "dog" }],
    operationalEmail: false,
    marketingEmail: false,
    marketingSms: false,
  };
  const insert = () =>
    db.query<{ result: { id: string; duplicate: boolean } }>(
      "select submit_request($1::jsonb,$2,null) as result",
      [JSON.stringify(payload), "hash-one"],
    );
  const first = (await insert()).rows[0].result;
  assert.equal(first.duplicate, false);
  const retry = (await insert()).rows[0].result;
  assert.equal(retry.id, first.id);
  assert.equal(retry.duplicate, true);
  assert.equal(
    (
      await db.query<{ count: number }>(
        "select count(*)::int as count from customers",
      )
    ).rows[0].count,
    1,
  );
  await assert.rejects(
    db.query("select submit_request($1::jsonb,$2,null)", [
      JSON.stringify(payload),
      "changed",
    ]),
    /idempotency conflict/,
  );
  const invalid = {
    ...payload,
    idempotencyKey: "a01f713c-3377-4aba-8f49-6d4bb342930a",
    pets: [{ name: "Invalid", species: "bird" }],
  };
  await assert.rejects(
    db.query("select submit_request($1::jsonb,$2,null)", [
      JSON.stringify(invalid),
      "bad",
    ]),
  );
  assert.equal(
    (
      await db.query<{ count: number }>(
        "select count(*)::int as count from customers",
      )
    ).rows[0].count,
    1,
  );
  await db.exec(
    `grant usage on schema public,auth to anon,authenticated; grant select on all tables in schema public to anon,authenticated; set role anon;`,
  );
  assert.equal(
    (await db.query("select * from booking_requests")).rows.length,
    0,
  );
  await assert.rejects(insert(), /permission denied/);
  await db.exec("reset role; set role authenticated;");
  assert.equal(
    (await db.query("select * from booking_requests")).rows.length,
    0,
  );
  await assert.rejects(
    db.query("select review_request($1,$2)", [first.id, "In review"]),
    /unauthorized/,
  );
  await db.exec(
    `reset role; insert into auth.users values('11111111-1111-4111-8111-111111111111'); insert into staff_members values('11111111-1111-4111-8111-111111111111','staff'); set request.jwt.claim.sub='11111111-1111-4111-8111-111111111111'; set role authenticated;`,
  );
  assert.equal(
    (await db.query("select * from booking_requests")).rows.length,
    1,
  );
  await assert.rejects(
    db.query("select review_request($1,$2)", [first.id, "Confirmed"]),
    /approval disabled/,
  );
  await db.query("select review_request($1,$2)", [first.id, "In review"]);
  await db.query("select review_request($1,$2)", [first.id, "Declined"]);
  await assert.rejects(
    db.query("select review_request($1,$2)", [first.id, "In review"]),
    /terminal/,
  );
  await db.exec("reset role;");
  assert.equal(
    (await db.query<{ public: boolean }>("select public from storage.buckets"))
      .rows[0].public,
    false,
  );
  await db.close();
});
