import sharp from "sharp";
import fs from "node:fs/promises";
const path = "docs/sources/asset-manifest.json";
const assets = JSON.parse(await fs.readFile(path));
for (const a of assets) {
  if (!a.local_path) continue;
  const m = await sharp(a.local_path).metadata();
  a.width = m.width;
  a.height = m.height;
}
await fs.writeFile(path, JSON.stringify(assets, null, 2));
const picks = assets.filter((a) =>
  /dog1.png|dog13.jpg|cat1.png|Suites1.png|Suites14.jpg|Pool1.jpg|Grooming12.jpg|Staff\/s|Kennel\/k1.jpg|Waterfall\/f1.jpg|General\/g1.jpg/.test(
    a.local_path || "",
  ),
);
const tiles = await Promise.all(
  picks.map(async (a, i) => ({
    input: await sharp(a.local_path)
      .resize(240, 180, { fit: "contain", background: "#eee" })
      .extend({ bottom: 30, background: "#fff" })
      .composite([
        {
          input: Buffer.from(
            `<svg width="240" height="30"><text x="5" y="20" font-size="13">${a.local_path.split("/").slice(-2).join("/")}</text></svg>`,
          ),
          top: 180,
          left: 0,
        },
      ])
      .png()
      .toBuffer(),
    top: Math.floor(i / 4) * 210,
    left: (i % 4) * 240,
  })),
);
await sharp({
  create: {
    width: 960,
    height: Math.ceil(picks.length / 4) * 210,
    channels: 3,
    background: "#fff",
  },
})
  .composite(tiles)
  .png()
  .toFile("/tmp/cph-contact-sheet.png");
