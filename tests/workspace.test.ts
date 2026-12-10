import test from "node:test";
import assert from "node:assert/strict";
import { database, staffId, synthetic } from "./helpers/database";
test("full migrated workflow preserves snapshots, audits edits, gates documents, and enforces outsider RLS", async () => {
  const db = await database();
  try {
    await db.exec(
      `insert into auth.users values('${staffId}');insert into staff_members(user_id,role,display_name) values('${staffId}','staff','Synthetic reviewer');insert into upload_ledger(path) values('quarantine/synthetic.pdf');`,
    );
    const result = await db.query<{ r: { id: string } }>(
      "select submit_request($1,$2,$3) r",
      [JSON.stringify(synthetic), "hash", "quarantine/synthetic.pdf"],
    );
    const rid = result.rows[0].r.id;
    const c = (await db.query<any>("select * from customers")).rows[0],
      pets = (await db.query<any>("select * from pets order by name")).rows,
      doc = (await db.query<any>("select * from documents")).rows[0];
    assert.equal(pets.length, 2);
    assert.equal(c.emergency_name, synthetic.emergencyName);
    assert.equal(doc.scan_status, "unconfigured");
    await db.exec(
      `set request.jwt.claim.sub='${staffId}';set role authenticated;`,
    );
    const changes = {
      name: "Synthetic Updated",
      email: c.email,
      phone: c.phone,
      emergency_name: "New contact",
      emergency_phone: "5555550102",
      vet: "New synthetic vet",
    };
    await db.query("select edit_customer($1,1,$2,$3)", [
      c.id,
      JSON.stringify(changes),
      "Corrected contact",
    ]);
    await assert.rejects(
      db.query("select edit_customer($1,1,$2,$3)", [
        c.id,
        JSON.stringify(changes),
        "Stale",
      ]),
      /stale/,
    );
    await db.query("select edit_pet($1,1,$2,$3)", [
      pets[0].id,
      JSON.stringify({
        name: "Updated pet",
        species: "dog",
        breed: "Mix",
        age: "5",
        care: "Updated care",
      }),
      "New care directions",
    ]);
    assert.deepEqual(
      (await db.query<any>("select payload from booking_requests")).rows[0]
        .payload,
      synthetic,
    );
    await assert.rejects(
      db.query("select review_document($1,1,$2,$3,$4)", [
        doc.id,
        "accepted",
        "Reviewed",
        "[]",
      ]),
      /clean scan required/,
    );
    await db.query("select review_document($1,1,$2,$3,$4)", [
      doc.id,
      "needs replacement",
      "Unreadable supplied copy",
      "[]",
    ]);
    await db.exec("reset role;");
    await db.query("update documents set scan_status='clean' where id=$1", [
      doc.id,
    ]); // Explicit synthetic scan fixture; never production scanner.
    await db.exec("set role authenticated;");
    await db.query("select review_document($1,2,$2,$3,$4)", [
      doc.id,
      "accepted",
      "Staff transcribed supplied record",
      JSON.stringify([
        { pet_id: pets[0].id, vaccine: "Rabies", date: "2026-01-12" },
      ]),
    ]);
    assert.equal(
      (await db.query<any>("select status from booking_requests")).rows[0]
        .status,
      "Requested",
    );
    await db.query("select annotate_request($1,$2,$3,true)", [
      rid,
      "Synthetic internal note",
      staffId,
    ]);
    await db.query("select review_request($1,$2)", [rid, "In review"]);
    assert.equal(
      (await db.query<any>("select count(*)::int n from operational_history"))
        .rows[0].n,
      8,
    );
    assert.equal(
      (await db.query<any>("select reviewed_by from documents")).rows[0]
        .reviewed_by,
      staffId,
    );
    await assert.rejects(
      db.query("select review_request($1,$2)", [rid, "Confirmed"]),
      /approval disabled/,
    );
    await db.exec(
      "reset role;set request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';set role authenticated;",
    );
    for (const table of [
      "customers",
      "pets",
      "booking_requests",
      "documents",
      "request_notes",
      "operational_history",
      "request_workspace",
    ])
      assert.equal(
        (await db.query("select * from " + table)).rows.length,
        0,
        table,
      );
    await assert.rejects(
      db.query("select edit_customer($1,2,$2,$3)", [
        c.id,
        JSON.stringify(changes),
        "Attack",
      ]),
      /unauthorized/,
    );
    await assert.rejects(
      db.query("select review_document($1,3,$2,$3,$4)", [
        doc.id,
        "accepted",
        "Attack",
        "[]",
      ]),
      /unauthorized/,
    );
  } finally {
    await db.close();
  }
});
test("concurrent intake replays converge; abandoned upload cleanup cannot delete an attached document", async () => {
  const db = await database();
  try {
    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        db.query<any>("select submit_request($1,$2,null) r", [
          JSON.stringify(synthetic),
          "same",
        ]),
      ),
    );
    assert.equal(new Set(results.map((r) => r.rows[0].r.id)).size, 1);
    assert.equal(
      (await db.query<any>("select count(*)::int n from pets")).rows[0].n,
      2,
    );
    await db.exec(
      "insert into upload_ledger(path,created_at) values('quarantine/orphan.pdf',now()-interval '2 hours'),('quarantine/attached.pdf',now()-interval '2 hours');",
    );
    const second = {
      ...synthetic,
      idempotencyKey: "a01f713c-3377-4aba-8f49-6d4bb342930a",
      kind: "grooming",
    };
    await db.query("select submit_request($1,$2,$3)", [
      JSON.stringify(second),
      "second",
      "quarantine/attached.pdf",
    ]);
    assert.equal(
      (
        await db.query<any>(
          "select claim_orphan('quarantine/attached.pdf',now()-interval '1 hour') ok",
        )
      ).rows[0].ok,
      false,
    );
    assert.equal(
      (
        await db.query<any>(
          "select claim_orphan('quarantine/orphan.pdf',now()-interval '1 hour') ok",
        )
      ).rows[0].ok,
      true,
    );
    await assert.rejects(
      db.query("select submit_request($1,$2,$3)", [
        JSON.stringify({
          ...synthetic,
          idempotencyKey: "b01f713c-3377-4aba-8f49-6d4bb342930a",
        }),
        "third",
        "quarantine/orphan.pdf",
      ]),
      /lease missing/,
    );
    assert.equal(
      (await db.query<any>("select count(*)::int n from customers")).rows[0].n,
      2,
    );
    for (let i = 0; i < 3; i++)
      assert.equal(
        (
          await db.query<any>("select take_rate_limit($1,2,600) ok", [
            "synthetic-key",
          ])
        ).rows[0].ok,
        i < 2,
      );
  } finally {
    await db.close();
  }
});
