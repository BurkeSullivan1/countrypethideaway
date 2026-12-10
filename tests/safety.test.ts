import test from "node:test";
import assert from "node:assert/strict";
import {
  limitedBody,
  scanProvider,
  verifyCaptcha,
} from "../src/lib/intake-safety";
test("streamed request cap works without Content-Length", async () => {
  await assert.rejects(
    limitedBody(
      new Request("http://localhost", {
        method: "POST",
        body: "x".repeat(5000),
      }),
      4096,
    ),
    /too large/,
  );
  assert.equal(
    (
      await limitedBody(
        new Request("http://localhost", { method: "POST", body: "ok" }),
        4096,
      )
    ).toString(),
    "ok",
  );
});
test("unconfigured scanner never invents a clean result; required captcha fails closed", async () => {
  const saved = { ...process.env };
  delete process.env.SCAN_PROVIDER_URL;
  delete process.env.SCAN_PROVIDER_TOKEN;
  assert.equal(
    (await scanProvider().scan(new Uint8Array(), "application/pdf")).status,
    "unconfigured",
  );
  process.env.INTAKE_REQUIRE_CAPTCHA = "true";
  delete process.env.TURNSTILE_SECRET_KEY;
  assert.equal(await verifyCaptcha(""), false);
  process.env = saved;
});
test("scanner adapter fails closed on outage, malformed verdict and insecure endpoint", async () => {
  const saved = { ...process.env },
    original = globalThis.fetch;
  try {
    process.env.SCAN_PROVIDER_URL = "https://scanner.example.test/scan";
    process.env.SCAN_PROVIDER_TOKEN = "synthetic";
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ status: "unknown" }), { status: 200 });
    assert.equal(
      (await scanProvider().scan(new Uint8Array(), "application/pdf")).status,
      "error",
    );
    globalThis.fetch = async () => {
      throw new Error("synthetic outage");
    };
    assert.equal(
      (await scanProvider().scan(new Uint8Array(), "application/pdf")).status,
      "error",
    );
    process.env.SCAN_PROVIDER_URL = "http://scanner.example.test/scan";
    assert.equal(
      (await scanProvider().scan(new Uint8Array(), "application/pdf")).status,
      "error",
    );
  } finally {
    process.env = saved;
    globalThis.fetch = original;
  }
});
