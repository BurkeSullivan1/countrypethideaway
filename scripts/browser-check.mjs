// Browser acceptance check. Start the production app first (npm run build && npx next start -p 3002).
// Third-party requests (Google Fonts, Google Maps) are stubbed so results do not depend on the network.
// Set SCREENSHOT_DIR to also save full-page screenshots of every page at every width.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3002";
const shots = process.env.SCREENSHOT_DIR;
const pages = [
  "/",
  "/boarding",
  "/suites",
  "/grooming",
  "/pool",
  "/rates",
  "/about",
  "/gallery",
  "/policies",
  "/contact",
];
const widths = [390, 768, 1024, 1440];
const retired = [
  "/request-a-stay",
  "/request-grooming",
  "/dashboard",
  "/privacy",
];

const browser = await chromium.launch({
  executablePath:
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const context = await browser.newContext();
await context.route(
  (url) => url.origin !== new URL(base).origin,
  (route) => route.fulfill({ status: 204, body: "" }),
);
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (r) => {
  if (r.url().startsWith(base) && r.status() >= 400)
    errors.push(`${r.status()} ${r.url()}`);
});
if (shots) await fs.mkdir(shots, { recursive: true });

async function scrollThrough() {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle");
}

// Every page: status, one h1, title and description, no forms or dead links, images load.
await page.setViewportSize({ width: 1440, height: 1000 });
const titles = new Set();
for (const path of pages) {
  const response = await page.goto(base + path);
  assert.equal(response.status(), 200, path);
  assert.equal(await page.locator("h1").count(), 1, `h1 ${path}`);
  const title = await page.title();
  assert.ok(title.includes("Country Pet Hideaway"), `title ${path}`);
  assert.ok(!titles.has(title), `duplicate title ${path}`);
  titles.add(title);
  const description = await page
    .locator('meta[name="description"]')
    .getAttribute("content");
  assert.ok(description && description.length > 50, `description ${path}`);
  assert.equal(
    await page.locator('meta[name="robots"]').count(),
    0,
    `robots meta ${path}`,
  );
  assert.equal(
    await page.locator("form, input, textarea, select").count(),
    0,
    `form ${path}`,
  );
  const hrefs = await page
    .locator("a[href]")
    .evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  for (const href of hrefs)
    assert.doesNotMatch(
      href,
      /request-a-stay|request-grooming|dashboard|privacy/,
      `link ${href} on ${path}`,
    );
  const body = await page.locator("body").innerText();
  assert.doesNotMatch(
    body,
    /request a stay|request grooming|staff sign in|online booking/i,
    `copy ${path}`,
  );
  await scrollThrough();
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

// No sideways scrolling on any page at any width.
for (const width of widths) {
  await page.setViewportSize({ width, height: 900 });
  for (const path of pages) {
    await page.goto(base + path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    assert.equal(overflow, 0, `overflow ${path} at ${width}px`);
    if (shots)
      await page.screenshot({
        path: `${shots}/${path === "/" ? "home" : path.slice(1)}-${width}.png`,
        fullPage: true,
      });
  }
}

// Header call button: number on desktop, short label on mobile; Contact in the main nav.
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(base);
const call = page.locator("header .header-call");
assert.equal(await call.getAttribute("href"), "tel:+16107752876");
assert.equal((await call.innerText()).trim(), "Call 610-775-2876");
assert.equal(
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Contact" })
    .count(),
  1,
);
assert.equal(
  await page
    .locator("footer")
    .getByRole("link", { name: "Contact", exact: true })
    .count(),
  1,
);
const hero = page.locator(".hero-copy .actions");
assert.equal(
  await hero.getByRole("link", { name: "Call to Book" }).getAttribute("href"),
  "tel:+16107752876",
);
assert.equal(
  await hero.getByRole("link", { name: "Contact Us" }).getAttribute("href"),
  "/contact",
);
const jsonLd = JSON.parse(
  await page.locator('script[type="application/ld+json"]').innerText(),
);
assert.equal(jsonLd["@type"], "LocalBusiness");
await page.setViewportSize({ width: 390, height: 844 });
assert.equal((await call.innerText()).trim(), "Call to Book");

// Mobile menu reaches the contact page and closes.
await page.getByText("Menu", { exact: true }).click();
await page
  .getByRole("navigation", { name: "Mobile navigation" })
  .getByRole("link", { name: "Contact", exact: true })
  .click();
await page.waitForURL(base + "/contact");
assert.equal(await page.locator(".mobile-nav").getAttribute("open"), null);

// Contact page: call and directions near the top on mobile, details, hours, map.
const actions = page.locator(".contact-actions");
const callBox = await actions
  .getByRole("link", { name: "Call 610-775-2876" })
  .boundingBox();
const directions = actions.getByRole("link", { name: "Get Directions" });
const directionsBox = await directions.boundingBox();
assert.ok(callBox.height >= 48 && directionsBox.height >= 48, "tap targets");
assert.ok(
  callBox.y < 844 && directionsBox.y < 844,
  "mobile actions above the fold",
);
assert.equal(await directions.getAttribute("target"), "_blank");
assert.match(
  await directions.getAttribute("href"),
  /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=748/,
);
assert.equal(
  (await page
    .locator('a[href="mailto:RamminRetrievers@comcast.net"]')
    .count()) > 0,
  true,
);
assert.equal(
  (await page
    .locator('a[href="https://www.facebook.com/countrypethideaway/"]')
    .count()) > 0,
  true,
);
assert.equal(
  await page.locator('main a[href="/policies#holiday-hours"]').count(),
  1,
);
const contactText = await page.locator("main").innerText();
for (const text of [
  "748 Vinemont Rd",
  "Reinholds, PA 17569",
  "9–10",
  "7–8",
  "Grooming is by appointment",
  "Call to arrange a visit",
])
  assert.ok(contactText.includes(text), `contact text: ${text}`);
const map = page.locator(".contact-map iframe");
assert.equal(await map.count(), 1);
assert.equal(await map.getAttribute("loading"), "lazy");
assert.ok((await map.getAttribute("title")).length > 10);
assert.equal(
  await map.getAttribute("src"),
  "https://www.google.com/maps?q=748+Vinemont+Rd,+Reinholds,+PA+17569&output=embed",
);
await page.goto(base + "/policies#holiday-hours");
assert.equal(await page.locator("#holiday-hours").count(), 1);

// Redirects: legacy site pages and retired routes.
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
    (await page.request.get(`${base}/${old}`, { maxRedirects: 0 })).status(),
    308,
    old,
  );
for (const path of [
  ...retired,
  "/dashboard/customers",
  "/request-a-stay/anything",
]) {
  const r = await page.request.get(base + path, { maxRedirects: 0 });
  assert.equal(r.status(), 308, path);
  assert.equal(new URL(r.headers().location, base).pathname, "/contact", path);
}
for (const path of ["/api/requests", "/api/staff/login"])
  assert.equal(
    (await page.request.post(base + path, { maxRedirects: 0 })).status(),
    404,
    path,
  );

// Search engine and icon files.
const robotsTxt = await (await page.request.get(base + "/robots.txt")).text();
assert.match(robotsTxt, /Allow: \//);
assert.doesNotMatch(robotsTxt, /Disallow: \//);
const sitemapXml = await (await page.request.get(base + "/sitemap.xml")).text();
for (const path of pages)
  assert.ok(
    sitemapXml.includes(path === "/" ? "/</loc>" : `${path}</loc>`),
    `sitemap ${path}`,
  );
for (const icon of ["/favicon.ico", "/icon.svg", "/apple-icon.png"])
  assert.equal((await page.request.get(base + icon)).status(), 200, icon);

assert.deepEqual(errors, []);
await browser.close();
console.log(
  `PASS: ${pages.length} pages (titles, descriptions, no forms or retired links, images), no sideways scroll at ${widths.join("/")}px, header/hero calls, mobile menu, contact page and map, ${8 + retired.length + 2} redirects, retired APIs 404, robots/sitemap/icons.`,
);
