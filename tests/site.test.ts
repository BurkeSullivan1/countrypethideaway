import { test } from "node:test";
import assert from "node:assert/strict";
import config from "../next.config";
import sitemap, { sitePaths } from "../src/app/sitemap";
import robots from "../src/app/robots";
import { business, nav, siteUrl } from "../src/lib/content";
import { localBusiness, jsonLd } from "../src/lib/structured-data";
import { owners, team } from "../src/lib/team";
import { rates } from "../src/lib/pricing";
import { gallery } from "../src/lib/gallery";
import fs from "node:fs";
import path from "node:path";

test("retired form, staff, and privacy routes redirect permanently to /contact", async () => {
  const redirects = await config.redirects!();
  for (const path of [
    "/request-a-stay",
    "/request-grooming",
    "/dashboard",
    "/privacy",
  ]) {
    for (const source of [path, `${path}/:rest*`]) {
      const r = redirects.find((x) => x.source === source);
      assert.ok(r, `missing redirect for ${source}`);
      assert.equal(r.destination, "/contact");
      assert.equal(r.permanent, true);
    }
  }
});

test("legacy site URLs still redirect", async () => {
  const redirects = await config.redirects!();
  assert.ok(
    redirects.some(
      (r) => r.source === "/Contact/index.html" && r.destination === "/contact",
    ),
  );
  assert.ok(redirects.some((r) => r.source === "/index.html"));
});

test("site URL defaults to the Vercel domain without a trailing slash", () => {
  assert.equal(
    siteUrl,
    (
      process.env.NEXT_PUBLIC_SITE_URL ||
      "https://countrypethideaway.vercel.app"
    ).replace(/\/+$/, ""),
  );
  assert.ok(!siteUrl.endsWith("/"));
});

test("sitemap lists every public page and nothing retired", () => {
  const urls = sitemap().map((e) => e.url);
  assert.equal(urls.length, sitePaths.length);
  assert.ok(urls.includes(`${siteUrl}/contact`));
  assert.ok(urls.includes(`${siteUrl}/`));
  for (const url of urls) {
    assert.ok(url.startsWith(siteUrl));
    assert.doesNotMatch(url, /request|dashboard|privacy/);
  }
});

test("robots allows indexing and points at the sitemap", () => {
  const r = robots();
  assert.deepEqual(r.rules, { userAgent: "*", allow: "/" });
  assert.equal(r.sitemap, `${siteUrl}/sitemap.xml`);
});

test("LocalBusiness JSON-LD has name, address, phone, email, hours, and Facebook", () => {
  const data = JSON.parse(jsonLd(localBusiness));
  assert.equal(data["@type"], "LocalBusiness");
  assert.equal(data.name, "Country Pet Hideaway");
  assert.equal(data.telephone, "+1-610-775-2876");
  assert.equal(data.email, "RamminRetrievers@comcast.net");
  assert.deepEqual(
    [
      data.address.streetAddress,
      data.address.addressLocality,
      data.address.addressRegion,
      data.address.postalCode,
    ],
    ["748 Vinemont Rd", "Reinholds", "PA", "17569"],
  );
  assert.deepEqual(
    data.openingHoursSpecification.map(
      (h: { opens: string; closes: string; dayOfWeek: string[] }) => [
        h.opens,
        h.closes,
        h.dayOfWeek.length,
      ],
    ),
    [
      ["09:00", "10:00", 7],
      ["19:00", "20:00", 7],
    ],
  );
  assert.deepEqual(data.sameAs, [
    "https://www.facebook.com/countrypethideaway/",
  ]);
});

test("JSON-LD serialization escapes HTML", () => {
  assert.doesNotMatch(jsonLd({ x: "</script><script>" }), /</);
});

test("contact details are consistent", () => {
  assert.equal(business.tel, "tel:+16107752876");
  assert.equal(business.phone, "610-775-2876");
  assert.match(
    business.mapEmbed,
    /^https:\/\/www\.google\.com\/maps\?q=.*&output=embed$/,
  );
  assert.doesNotMatch(business.mapEmbed, /key=/);
  assert.match(
    business.directions,
    /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/,
  );
});

test("Contact is in the main navigation", () => {
  assert.ok(
    nav.some(([name, href]) => name === "Contact" && href === "/contact"),
  );
});

test("team tenure is shown as a start year, never a computed count", () => {
  for (const m of [...owners, ...team]) {
    if (m.since) assert.match(m.since, /^(early |late )?\d{4}$/);
  }
});

test("second-pet boarding rates are add-ons whose notes match the prices", () => {
  const rate = (label: string) => rates.find((r) => r.label === label)!;
  for (const [first, second, pet] of [
    ["One dog", "Second dog, sharing", "dog"],
    ["One cat", "Second cat, sharing", "cat"],
  ] as const) {
    const a = rate(first);
    const b = rate(second);
    assert.equal(b.additional, true);
    assert.equal(
      b.note,
      `Added to the first ${pet}’s $${a.amount}. Two ${pet}s = $${a.amount! + b.amount!} / day.`,
    );
  }
  assert.ok(!rates.some((r) => /total\)/.test(r.label)));
});

test("every team and gallery photo exists, with alt text", () => {
  for (const m of [...owners, ...team]) {
    assert.ok(
      fs.existsSync(path.join("public/images/Staff", m.photo)),
      `missing ${m.photo}`,
    );
    assert.ok(m.alt?.startsWith(m.name.split(" ")[0]), `alt for ${m.name}`);
  }
  const srcs = gallery.flatMap((s) => s.photos.map((p) => p.src));
  assert.equal(new Set(srcs).size, srcs.length, "duplicate gallery photo");
  for (const section of gallery)
    for (const photo of section.photos) {
      assert.ok(fs.existsSync(path.join("public/images", photo.src)), photo.src);
      assert.ok(photo.alt.length > 15 && photo.caption.length > 0, photo.src);
    }
});

test("Gallery is in the main navigation", () => {
  assert.ok(
    nav.some(([name, href]) => name === "Gallery" && href === "/gallery"),
  );
});
