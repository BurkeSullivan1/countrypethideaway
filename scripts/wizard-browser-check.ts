import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import {
  fillStayWizard,
  fillFields,
  continueWizard,
} from "../tests/helpers/wizard";
async function main() {
  const browser = await chromium.launch({
    executablePath:
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(15000);
    const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3002";
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(base + "/request-a-stay");
    await continueWizard(page);
    assert.equal(await page.locator("[name=name]").isVisible(), true);
    await fillStayWizard(page, Buffer.from("%PDF-1.4\nSynthetic only"));
    await page
      .getByRole("button", { name: "Edit Synthetic Maple", exact: true })
      .click();
    assert.equal(
      await page.locator("[name=petName0]").inputValue(),
      "Synthetic Maple",
    );
    await page.locator("[name=species0]").selectOption("cat");
    await continueWizard(page);
    await continueWizard(page);
    assert.equal(
      await page.getByText("Private dog suite", { exact: true }).count(),
      0,
    );
    await continueWizard(page);
    await page.locator("[name=arrival]").fill("2030-12-25");
    assert.equal(await page.locator("[name=arrivalWindow] option").count(), 1);
    await continueWizard(page);
    assert.equal(await page.locator("[name=arrival]").isVisible(), true);
    await page.goto(base + "/request-a-stay");
    await fillStayWizard(page, Buffer.from("%PDF-1.4\nSynthetic only"));
    let attempts: string[] = [];
    await page.route("**/api/requests", async (route) => {
      const data = route.request().postData() || "";
      attempts.push(data);
      await route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({
          error: "Synthetic setup failure; request not saved.",
        }),
      });
    });
    await page.getByRole("button", { name: "Submit Stay Request" }).click();
    await page.locator(".request-wizard [role=alert]").waitFor();
    await page.getByRole("button", { name: "Submit Stay Request" }).click();
    await page.getByRole("button", { name: "Submit Stay Request" }).waitFor();
    assert.equal(attempts.length, 2);
    const id = (s: string) => s.match(/"idempotencyKey":"([^"]+)"/)?.[1];
    assert.ok(id(attempts[0]));
    assert.equal(id(attempts[0]), id(attempts[1]));
    assert.match(attempts[0], /Synthetic Fern/);
    assert.match(attempts[0], /filename="synthetic.pdf"/);
    await page.goto(base + "/request-grooming");
    await fillFields(page, {
      name: "Synthetic Groom",
      email: "groom@example.test",
      phone: "5555550100",
    });
    await continueWizard(page);
    await fillFields(page, {
      petName0: "Synthetic Dog",
      breed0: "Poodle",
      age0: "3",
    });
    assert.equal(
      await page.locator("[name=species0] option[value=cat]").count(),
      0,
    );
    await page
      .getByText("Share medications, care needs, or temperament", {
        exact: true,
      })
      .click();
    await page.locator("[name=care0]").fill("Synthetic gentle handling");
    await continueWizard(page);
    await page.getByText("Nail care", { exact: true }).click();
    await continueWizard(page);
    await fillFields(page, { arrival: "2030-12-25" });
    assert.equal(await page.locator("[name=arrivalWindow]").count(), 0);
    await continueWizard(page);
    await fillFields(page, {
      size: "Small",
      coat: "Short coat; gentle handling",
    });
    await continueWizard(page);
    await continueWizard(page);
    await continueWizard(page);
    await continueWizard(page);
    await page.locator("[name=policy]").check();
    await page.unroute("**/api/requests");
    let groomingPayload = "";
    await page.route("**/api/requests", async (route) => {
      groomingPayload = route.request().postData() || "";
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          receipt: "synthetic-wizard-reference",
          status: "Requested",
        }),
      });
    });
    await page.getByRole("button", { name: "Submit Grooming Request" }).click();
    await page.getByRole("heading", { name: "Request received." }).waitFor();
    assert.match(groomingPayload, /"service":"Nail care"/);
    assert.match(groomingPayload, /Synthetic gentle handling/);
    assert.doesNotMatch(groomingPayload, /"departure"/);
    await page.unroute("**/api/requests");
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 950 });
      await page.goto(base + "/request-a-stay");
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
      await page.screenshot({
        path: `/tmp/cph-wizard-${width}.png`,
        fullPage: true,
      });
      await page.goto(base);
      await page.waitForFunction(() => {
        const v = document.querySelector("video");
        return v && v.currentTime > 0;
      });
      await page.getByRole("button", { name: "Pause video" }).click();
      assert.equal(
        await page.locator("video").evaluate((v: HTMLVideoElement) => v.paused),
        true,
      );
      await page.screenshot({
        path: `/tmp/cph-video-${width}.png`,
        fullPage: true,
      });
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      );
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    assert.equal(await page.locator("video").getAttribute("src"), null);
    await page.goto(base + "/request-a-stay");
    assert.equal(
      await page
        .locator(".wizard-card")
        .evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS: wizard validation/branching, pet persistence, holiday rules, file persistence, retry idempotency, grooming payload, mobile layout, video playback/pause, reduced-motion fallback. Submission responses mocked only.",
    );
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
