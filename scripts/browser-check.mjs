import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath:
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3002";
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
for (const path of [
  "/",
  "/boarding",
  "/suites",
  "/grooming",
  "/pool",
  "/rates",
  "/about",
  "/gallery",
  "/contact",
  "/policies",
  "/privacy",
  "/request-a-stay",
  "/request-grooming",
  "/dashboard",
]) {
  const response = await page.goto(base + path);
  assert.equal(response.status(), 200, path);
  assert.equal(await page.locator("h1").count(), 1, path);
  // Scroll through the page so lazy-loaded images (e.g. next/image) load.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 50));
    }
  });
  await page.waitForLoadState("networkidle");
  assert.equal(
    await page
      .locator("img")
      .evaluateAll((imgs) =>
        imgs.every((i) => i.complete && i.naturalWidth > 0),
      ),
    true,
    `images ${path}`,
  );
}
await page.goto(base);
await page.screenshot({ path: "docs/home-desktop.png", fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
for (const path of [
  "/",
  "/rates",
  "/request-a-stay",
  "/gallery",
  "/dashboard",
]) {
  await page.goto(base + path);
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
    `overflow ${path}`,
  );
}
await page.goto(base);
await page.screenshot({ path: "docs/home-mobile.png", fullPage: true });
await page.getByText("Menu", { exact: true }).click();
await page
  .getByRole("navigation", { name: "Mobile navigation" })
  .getByRole("link", { name: "Contact", exact: true })
  .click();
await page.waitForURL(base + "/contact");
assert.equal(await page.locator(".mobile-nav").getAttribute("open"), null);
await page.goto(base + "/request-a-stay");
await page.locator("[name=name]").fill("Synthetic Visitor");
await page.locator("[name=email]").fill("synthetic@example.test");
await page.locator("[name=phone]").fill("5555550100");
await page.getByRole("button", { name: "Continue", exact: true }).click();
await page.locator("[name=petName0]").fill("Synthetic Pet");
await page.locator("[name=breed0]").fill("Mix");
await page.locator("[name=age0]").fill("2");
await page.getByRole("button", { name: "Add another pet" }).click();
assert.equal(await page.locator("[name=petName1]").count(), 1);
await page.getByRole("button", { name: "Remove pet 2" }).click();
const result = await page.evaluate(async () => {
  const r = await fetch("/api/requests", {
    method: "POST",
    body: new FormData(),
  });
  return { status: r.status, body: await r.json() };
});
assert.equal(result.status, 503);
assert.match(result.body.error, /No request has been saved/);
assert.equal(
  (
    await page.request.get(
      base + "/api/staff/documents/11111111-1111-4111-8111-111111111111",
    )
  ).status(),
  401,
);
assert.equal(
  (
    await page.request.post(base + "/api/staff/review", {
      headers: { Origin: base },
      form: { id: "11111111-1111-4111-8111-111111111111", status: "In review" },
    })
  ).status(),
  401,
);
assert.equal(
  (
    await page.request.post(base + "/api/requests", {
      headers: { Origin: "https://untrusted.example" },
    })
  ).status(),
  403,
);
for (const old of [
  "index.html",
  "Pet-Boarding/index.html",
  "Pet-Suites/index.html",
  "Dog-Pool/index.html",
  "Pet-Grooming/index.html",
  "Staff/index.html",
  "Contact/index.html",
  "Gallery/index.html",
])
  assert.equal(
    (await page.request.get(base + "/" + old, { maxRedirects: 0 })).status(),
    308,
  );
assert.deepEqual(errors, []);
await browser.close();
console.log(
  "PASS: 14 routes, local images, mobile layout/menu, multi-pet controls, setup failure, unauthorized API access, origin rejection, 8 redirects, no browser runtime errors.",
);
