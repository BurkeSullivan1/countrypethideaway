// Local integration evidence only: real app + embedded PostgreSQL; mocked Supabase Auth/Storage/HTTP facade.
import { fixture } from "../tests/helpers/supabase-fixture";
import { chromium } from "@playwright/test";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import assert from "node:assert/strict";
import { synthetic } from "../tests/helpers/database";
async function main() {
  const mock = await fixture(),
    base = "http://127.0.0.1:3014";
  const child = spawn(
    "node",
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3014",
    ],
    {
      env: {
        ...process.env,
        SUPABASE_URL: "http://127.0.0.1:54329",
        SUPABASE_SERVICE_ROLE_KEY: "synthetic-service-key",
        SUPABASE_ANON_KEY: "synthetic-anon-key",
        RATE_LIMIT_HMAC_SECRET: "synthetic-test-only-hmac",
        APP_ORIGIN: base,
        INTAKE_REQUIRE_CAPTCHA: "false",
        SCAN_PROVIDER_URL: "",
        SCAN_PROVIDER_TOKEN: "",
        TURNSTILE_SECRET_KEY: "",
        TURNSTILE_SITE_KEY: "",
      },
      stdio: "ignore",
    },
  );
  let browser;
  try {
    for (let i = 0; i < 100; i++) {
      try {
        if ((await fetch(base)).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 200));
    }
    browser = await chromium.launch({
      executablePath:
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      headless: true,
    });
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    page.on("response", async (r) => {
      if (r.url().includes("/api/") && r.status() >= 400)
        console.log("Synthetic fixture response", r.status(), await r.text());
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/request-a-stay");
    for (const [k, v] of Object.entries({
      name: synthetic.name,
      email: synthetic.email,
      phone: synthetic.phone,
      petName0: "Synthetic Maple",
      breed0: "Mix",
      age0: "4",
      arrival: "2030-06-10",
      departure: "2030-06-12",
      emergencyName: synthetic.emergencyName,
      emergencyPhone: synthetic.emergencyPhone,
      vet: synthetic.vet,
    }))
      await page.locator(`[name="${k}"]`).fill(v);
    await page.getByRole("button", { name: "Add another pet" }).click();
    for (const [k, v] of Object.entries({
      petName1: "Synthetic Fern",
      breed1: "Mix",
      age1: "2",
    }))
      await page.locator(`[name="${k}"]`).fill(v);
    await page.locator('[name="policy"]').check();
    const pdf = Buffer.from(
      "%PDF-1.4\nSynthetic vaccination fixture only\n%%EOF",
    );
    await page
      .locator('[name="document"]')
      .setInputFiles({
        name: "synthetic.pdf",
        mimeType: "application/pdf",
        buffer: pdf,
      });
    await page.getByRole("button", { name: "Submit Stay Request" }).click();
    await page.getByRole("heading", { name: "Request received." }).waitFor();
    console.log("Synthetic intake persisted");
    const r = (await mock.db.query<any>("select * from booking_requests"))
      .rows[0];
    assert.equal((await mock.db.query("select * from pets")).rows.length, 2);
    assert.equal(r.status, "Requested");
    const replay = async (payload: unknown, document = true) =>
      page.evaluate(
        async ({ payload, document }) => {
          const b = new FormData();
          b.set("payload", JSON.stringify(payload));
          if (document)
            b.set(
              "document",
              new File(
                ["%PDF-1.4\nSynthetic vaccination fixture only\n%%EOF"],
                "synthetic.pdf",
                { type: "application/pdf" },
              ),
            );
          const res = await fetch("/api/requests", { method: "POST", body: b });
          return { status: res.status, body: await res.json() };
        },
        { payload, document },
      );
    const replays = await Promise.all([
      replay(r.payload),
      replay(r.payload),
      replay(r.payload),
    ]);
    assert.equal(
      replays.every((x) => x.status === 200),
      true,
    );
    assert.equal(
      (await mock.db.query("select * from customers")).rows.length,
      1,
    );
    const g = {
      ...synthetic,
      idempotencyKey: crypto.randomUUID(),
      kind: "grooming",
      service: "Bath",
      size: "Small",
      coat: "Short",
    };
    assert.equal((await replay(g, false)).status, 201);
    mock.failNextUpload();
    assert.equal(
      (await replay({ ...synthetic, idempotencyKey: crypto.randomUUID() }))
        .status,
      500,
    );
    assert.equal(
      (await mock.db.query("select * from booking_requests")).rows.length,
      2,
    );
    await mock.db.exec(
      "update upload_ledger set created_at=now()-interval '3 hours' where status='uploading'",
    );
    const maintenanceEnv = {
      ...process.env,
      SUPABASE_URL: "http://127.0.0.1:54329",
      SUPABASE_SERVICE_ROLE_KEY: "synthetic-service-key",
    };
    const dry = await promisify(execFile)(
      "node",
      [
        "--import",
        "tsx",
        "scripts/backend-maintenance.ts",
        "orphans",
        "--older-than-hours=1",
      ],
      { env: maintenanceEnv },
    );
    assert.equal(JSON.parse(dry.stdout.trim()).removed, 0);
    const cleaned = await promisify(execFile)(
      "node",
      [
        "--import",
        "tsx",
        "scripts/backend-maintenance.ts",
        "orphans",
        "--older-than-hours=1",
        "--apply",
      ],
      { env: maintenanceEnv },
    );
    assert.equal(JSON.parse(cleaned.stdout.trim()).removed, 1);
    assert.equal(mock.files.size, 1);
    const doc = (await mock.db.query<any>("select * from documents")).rows[0];
    assert.equal(
      (
        await page.request.get(base + "/api/staff/documents/" + doc.id)
      ).status(),
      401,
    );
    await page.goto(base + "/dashboard");
    await page.getByLabel("Staff email").fill("staff@example.test");
    await page
      .getByLabel("Password", { exact: true })
      .fill("synthetic-password");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByRole("heading", { name: "Request workspace" }).waitFor();
    console.log("Synthetic staff signed in");
    await page.goto(base + "/dashboard/requests/" + r.id);
    await page.getByText("Quarantined:", { exact: false }).waitFor();
    assert.equal(
      (
        await page.request.get(base + "/api/staff/documents/" + doc.id)
      ).status(),
      423,
    );
    await page.getByLabel("Change status").selectOption("In review");
    await page
      .locator("form")
      .filter({ has: page.locator('[name="action"][value="transition"]') })
      .getByRole("button", { name: "Save changes" })
      .click();
    await page.getByText("Current status: In review — not confirmed").waitFor();
    await page
      .getByLabel("Internal note", { exact: true })
      .fill("Synthetic staff reviewed the request.");
    await page.getByLabel("Apply assignment change").check();
    await page
      .locator("select[name=assignee]")
      .selectOption("11111111-1111-4111-8111-111111111111");
    await page
      .locator("form")
      .filter({ has: page.locator('[name="action"][value="annotate"]') })
      .getByRole("button", { name: "Save changes" })
      .click();
    await page
      .getByText("Synthetic staff reviewed the request.", { exact: true })
      .waitFor();
    // Explicit test scan fixture, not a configured scanner or live scan verification.
    await mock.db.query(
      "update documents set scan_status='clean',scan_provider='synthetic-test-fixture' where id=$1",
      [doc.id],
    );
    await page.reload();
    const review = page
      .locator("form")
      .filter({ has: page.locator('[name="action"][value="document"]') });
    await review.locator("select[name=status]").selectOption("accepted");
    await review
      .getByLabel("Reason for change (required)")
      .fill("Synthetic review only");
    await review.getByRole("button", { name: "Save changes" }).click();
    await page
      .getByText("Reviewed by Synthetic reviewer", { exact: false })
      .waitFor();
    assert.equal(
      (
        await page.request.get(base + "/api/staff/documents/" + doc.id, {
          maxRedirects: 0,
        })
      ).status(),
      307,
    );
    await page.goto(base + "/dashboard/customers/" + r.customer_id);
    await page.getByLabel("Full name").fill("Synthetic Changed");
    await page
      .locator("form")
      .filter({ has: page.locator('[name="action"][value="customer"]') })
      .getByLabel("Reason for change (required)")
      .fill("Synthetic correction");
    await page
      .locator("form")
      .filter({ has: page.locator('[name="action"][value="customer"]') })
      .getByRole("button", { name: "Save changes" })
      .click();
    await page
      .getByRole("heading", { name: "Synthetic Changed", exact: true })
      .waitFor();
    assert.equal(
      (
        await mock.db.query<any>(
          "select payload from booking_requests where id=$1",
          [r.id],
        )
      ).rows[0].payload.name,
      synthetic.name,
    );
    const pet = (
      await mock.db.query<any>("select * from pets where customer_id=$1", [
        r.customer_id,
      ])
    ).rows[0];
    await page.goto(base + "/dashboard/pets/" + pet.id);
    await page
      .getByLabel("Care instructions", { exact: true })
      .fill("Synthetic updated care");
    await page
      .getByLabel("Reason for change (required)")
      .fill("Synthetic care update");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("Pet updated", { exact: true }).waitFor();
    await page.goto(base + "/dashboard/requests/" + r.id);
    await page.screenshot({
      path: "docs/workspace-desktop.png",
      fullPage: true,
    });
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await page.screenshot({
      path: "docs/workspace-mobile.png",
      fullPage: true,
    });
    // Populate more than the old 100-row cap with explicit synthetic pagination fixtures.
    await mock.db.query(
      `insert into booking_requests(customer_id,idempotency_key,payload_hash,kind,payload) select $1,gen_random_uuid(),'pagination-'||n,'stay',jsonb_build_object('name','Synthetic pagination '||n,'arrival','2030-07-10','accommodation','standard') from generate_series(1,105) n`,
      [r.customer_id],
    );
    await page.goto(base + "/dashboard?page=5");
    await page.getByText("Page 5 · 107 results", { exact: true }).waitFor();
    await page.goto(base + "/dashboard?kind=grooming");
    await page.getByText("Page 1 · 1 results", { exact: true }).waitFor();
    await page.goto(base + "/dashboard?document=accepted");
    await page.getByText("Page 1 · 1 results", { exact: true }).waitFor();
    await page.goto(base + "/dashboard?from=2030-07-01&to=2030-07-31");
    await page.getByText("Page 1 · 105 results", { exact: true }).waitFor();
    await page.goto(base + "/dashboard/customers?q=Changed");
    await page
      .getByRole("link", { name: "Synthetic Changed", exact: true })
      .waitFor();
    await page
      .context()
      .addCookies([{ name: "cph_staff", value: mock.expiredToken, url: base }]);
    assert.equal(
      (
        await page.request.get(base + "/api/staff/documents/" + doc.id)
      ).status(),
      401,
    );
    await page.goto(base + "/dashboard/customers");
    await page.waitForURL(base + "/dashboard");
    await page.getByRole("heading", { name: "Welcome back." }).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      "PASS LOCAL/MOCK: multi-pet form -> persisted SQL -> staff login -> quarantine -> request review/note/assignment -> synthetic clean fixture -> document acceptance -> customer/pet edits -> immutable snapshots/audit -> expired session denied. Boarding and grooming, duplicate replay, failed upload, 107-row pagination, service/date/document filters, customer search and responsive workspace verified. Hosted Auth/Storage and actual malware scanning NOT verified.",
    );
  } finally {
    if (browser) await browser.close();
    child.kill("SIGTERM");
    await new Promise<void>((resolve) => {
      if (child.exitCode !== null) resolve();
      else child.once("exit", () => resolve());
    });
    await mock.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
