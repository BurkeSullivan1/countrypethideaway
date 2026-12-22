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

// Any green left over from the old palette, in computed styles (photos excluded).
function findGreens() {
  const props = [
    "color", "backgroundColor", "backgroundImage", "borderTopColor",
    "borderRightColor", "borderBottomColor", "borderLeftColor", "outlineColor",
    "textDecorationColor", "fill", "stroke", "boxShadow", "textShadow",
  ];
  const isGreen = ([r, g, b, a = 1]) => {
    if (a === 0) return false;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max - min < 12) return false; // greys and near-whites
    let h;
    if (max === r) h = ((g - b) / (max - min)) % 6;
    else if (max === g) h = (b - r) / (max - min) + 2;
    else h = (r - g) / (max - min) + 4;
    h = (h * 60 + 360) % 360;
    return h >= 70 && h <= 170;
  };
  const hits = [];
  for (const el of [document.body, ...document.body.querySelectorAll("*")]) {
    for (const pseudo of [null, "::before", "::after"]) {
      const cs = getComputedStyle(el, pseudo);
      if (pseudo && cs.content === "none") continue;
      for (const prop of props)
        for (const m of String(cs[prop]).matchAll(/rgba?\(([^)]+)\)/g)) {
          const c = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
          if (isGreen(c))
            hits.push(`${el.tagName.toLowerCase()}.${el.className?.baseVal ?? el.className}${pseudo ?? ""} ${prop} ${m[0]}`);
        }
    }
  }
  return [...new Set(hits)].slice(0, 5);
}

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
    assert.deepEqual(
      await page.evaluate(findGreens),
      [],
      `green on ${path} at ${width}px`,
    );
    if (shots)
      await page.screenshot({
        path: `${shots}/${path === "/" ? "home" : path.slice(1)}-${width}.png`,
        fullPage: true,
      });
  }
}

// Header fits on one row with every nav label on one line, 320–1920px.
await page.goto(base);
for (let width = 320; width <= 1920; width += 10) {
  await page.setViewportSize({ width, height: 900 });
  const issues = await page.evaluate(() => {
    const out = [];
    const header = document.querySelector("header");
    const kids = [...header.children].filter(
      (el) => getComputedStyle(el).display !== "none",
    );
    for (const el of kids) {
      const b = el.getBoundingClientRect();
      if (b.left < -0.5 || b.right > innerWidth + 0.5)
        out.push(`${el.className} outside viewport`);
    }
    for (let i = 0; i < kids.length - 1; i++) {
      const a = kids[i].getBoundingClientRect();
      const b = kids[i + 1].getBoundingClientRect();
      if (a.right > b.left + 0.5) out.push(`${kids[i].className} overlaps`);
    }
    const nav = document.querySelector(".desktop-nav");
    if (getComputedStyle(nav).display !== "none") {
      const links = [...nav.querySelectorAll("a")];
      if (new Set(links.map((a) => Math.round(a.getBoundingClientRect().top))).size > 1)
        out.push("nav wraps");
      for (const a of links)
        if (a.querySelector("span").getClientRects().length > 1)
          out.push(`label wraps: ${a.innerText}`);
    }
    if (header.querySelector(".header-call").getBoundingClientRect().height > 60)
      out.push("call button wraps");
    return out;
  });
  assert.deepEqual(issues, [], `header at ${width}px`);
}

// Header call button: number on desktop, short label on mobile; Contact and Gallery in the main nav.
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
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Gallery" })
    .getAttribute("href"),
  "/gallery",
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

// Rates: second pets are shown as add-ons with the two-pet total.
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto(base + "/rates");
const rateText = (await page.locator(".rate-menu").innerText()).replace(/\u00a0/g, " ");
for (const text of [
  "Second dog, sharing",
  "+ $35 / day",
  "Added to the first dog’s $43. Two dogs = $78 / day.",
  "Second cat, sharing",
  "+ $20 / day",
  "Added to the first cat’s $25. Two cats = $45 / day.",
])
  assert.ok(rateText.includes(text), `rates: ${text}`);
assert.doesNotMatch(rateText, /two dogs total|two cats total/);

// Staff: every card has a photo; Barbie, Izzy and Mak use their new photos.
await page.goto(base + "/about");
assert.equal(await page.locator(".team-initials").count(), 0, "no placeholders");
const staffPhoto = (name) =>
  page.locator(".team-card", { has: page.locator("h3", { hasText: name }) }).locator("img");
assert.match(await staffPhoto("Barbie").getAttribute("src"), /barbie\.jpg/);
assert.match(await staffPhoto("Barbie").getAttribute("alt"), /^Barbie /);
assert.match(await staffPhoto("Izzy").getAttribute("src"), /izzy-2026\.jpg/);
assert.equal(
  await staffPhoto("Izzy").getAttribute("alt"),
  "Izzy smiling and holding a red blanket",
);
assert.match(await staffPhoto("Mak Knecht").getAttribute("src"), /mak-knecht-2026\.jpg/);
const makCard = await page
  .locator(".team-card", { has: page.locator("h3", { hasText: "Mak Knecht" }) })
  .innerText();
assert.ok(makCard.includes("Pet First Aid & CPR Certified"), "Mak CPR");
assert.ok(makCard.includes("National Dog Grooming Association member"), "Mak NDGAA");

// Gallery: four sections, optimized lazy images with alt text and captions.
await page.goto(base + "/gallery");
assert.deepEqual(
  await page.locator(".gallery-section h2").allInnerTexts(),
  ["Dogs", "Cats", "Grooming", "The Property"],
);
const galleryImages = await page.locator(".gallery img").evaluateAll((imgs) =>
  imgs.map((i) => ({ alt: i.alt, lazy: i.loading === "lazy", srcset: !!i.srcset })),
);
assert.equal(galleryImages.length, 24);
assert.ok(
  galleryImages.every((i) => i.alt.length > 15 && i.lazy && i.srcset),
  "gallery images",
);
assert.equal(await page.locator(".gallery figcaption").count(), 24);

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
const iconSvg = await (await page.request.get(base + "/icon.svg")).text();
assert.match(iconSvg, /#a32024/);
assert.doesNotMatch(iconSvg, /#315c46|#8aa477|#e6efdc|#f7faf4/);

assert.deepEqual(errors, []);
await browser.close();
console.log(
  `PASS: ${pages.length} pages (titles, descriptions, no forms or retired links, images), no sideways scroll or green at ${widths.join("/")}px, header fits 320–1920px, header/hero calls, rates, staff photos, gallery sections, mobile menu, contact page and map, ${8 + retired.length + 2} redirects, retired APIs 404, robots/sitemap/icons.`,
);
