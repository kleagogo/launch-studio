// Measure only the public listing thumbnails. The output has no source pixels.
import { load } from "cheerio";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
const catalog = JSON.parse(await readFile("src/projects/library.json", "utf8"));
const wanted = {
  "Branding Style Guides":
    /^(Ghia|Farmtech|Bumble|Standard Bank|GitHub|The Guardian|IBM|Discord|Tetris|Burger King|Adobe|Nasa|ESPN|Georgia Aquarium|TransLink|Air Greenland Group|Trustpilot|Amazon Music|Colour Memory|Meevaa Foods|Cal Poly Humboldt)$/i,
  Rebrand:
    /^(Trust|owner|Google|Docker|remote|Visa|helloasso|lululemon|linda hall|mecha|caixa|tabbbb)$/i,
  "Design Spells":
    /resend|calendar|sheet|shopify|history|swipe|music|animation|map|camera/i,
  Curated:
    /^(Zetta Joule|Pylon|Prado|Sandbar|Span|Clusia|Sphere|Zero|Plnty App|Krea 3|Subframe|Santal|Motion Grid|Inflight|Planes|VS Goods)$/i,
  "Design System Hunt":
    /^(Cloudscape|Blueprint|Wired Elements|Wedges|Canva App UI Kit|Fluent 2|Helios|Intergalactic|Porsche Design System v3)$/i,
  SaaSFrame: /^(mailchimp|figma|chatbase|cosmos|surbee)$/i,
};
const allowed = new Set([
  "brandingstyleguides.com",
  "cdn.rebrand.gallery",
  "cdn.designspells.com",
  "www.designsystemhunt.com",
  "media.saasframe.io",
  "craftwork-files.b-cdn.net",
]);
const profiles = {},
  queue = [];
for (const lib of Object.keys(wanted)) {
  const entries = catalog.filter(
    (v) => v.library === lib && wanted[lib].test(v.name),
  );
  const origin = new URL(entries[0].url);
  const $ = load(
    process.argv[2]
      ? await readFile(process.argv[2] + "/" + origin.host, "utf8")
      : await fetch(origin.origin).then((r) => r.text()),
  );
  for (const v of entries) {
    const path = new URL(v.url).pathname;
    const tag = $("a[href]").filter((_, el) =>
      [v.url, path].includes(el.attribs.href),
    );
    let src =
      tag.find("img").attr("src") || tag.parent().find("img").attr("src");
    if (!src) continue;
    const url = new URL(src, origin);
    if (url.protocol !== "https:" || !allowed.has(url.host)) continue;
    queue.push([v, url]);
  }
}
await writeFile(
  "src/projects/thumbnails.json",
  JSON.stringify(
    Object.fromEntries(queue.map(([v, u]) => [v.url, u.href])),
    null,
    2,
  ) + "\n",
);
if (process.argv.includes("--links-only")) process.exit(0);
const hex = (arr) =>
  "#" + arr.map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
async function measure([v, url]) {
  const res = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (
    !res.ok ||
    !res.headers.get("content-type")?.startsWith("image/") ||
    Number(res.headers.get("content-length")) > 4000000
  )
    throw Error(res.status);
  const data = await res.arrayBuffer();
  if (data.byteLength > 4e6) throw Error("large");
  const meta = await sharp(Buffer.from(data), { limitInputPixels: 2e7 }).metadata();
  if (Math.min(meta.width, meta.height) < 96) return;
  const px = await sharp(Buffer.from(data), { limitInputPixels: 2e7 })
    .flatten({ background: "#ffffff" })
    .toColourspace("srgb")
    .resize(72, 48, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();
  const bins = new Map(),
    brightness = [],
    density = [0, 0, 0];
  for (let j = 0; j < px.length; j += 3) {
    const rgb = [px[j], px[j + 1], px[j + 2]],
      key = rgb.map((n) => n >> 5).join("");
    const bin = bins.get(key) || [0, 0, 0, 0];
    rgb.forEach((v, i) => (bin[i] += v));
    bin[3]++;
    bins.set(key, bin);
    const l = rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    const n = j / 3;
    brightness.push(l);
    if (
      (n % 72 && Math.abs(l - brightness[n - 1]) > 32) ||
      (n >= 72 && Math.abs(l - brightness[n - 72]) > 32)
    )
      density[Math.floor((n % 72) / 24)]++;
  }
  const colors = [...bins.values()]
    .filter((b) => b[3] > 8)
    .sort((a, b) => b[3] - a[3])
    .map((b) => b.slice(0, 3).map((v) => v / b[3]));
  const base = colors[0],
    distance = (c) => Math.hypot(...c.map((v, i) => v - base[i]));
  const accent = colors
    .slice(1, 14)
    .sort((a, b) => distance(b) - distance(a))[0];
  if (!accent || distance(accent) < 75) throw Error("flat");
  profiles[v.url] = {
    base: hex(base),
    accent: hex(accent),
    detail: Math.round(density.reduce((a, b) => a + b) / 34.56),
    focus: ["left", "center", "right"][density.indexOf(Math.max(...density))],
  };
}
async function run() {
  while (queue.length) {
    const pair = queue.shift();
    try {
      await measure(pair);
    } catch (e) {
      console.log(pair[0].name, String(e).slice(0, 80));
    }
  }
}
await Promise.all([run(), run(), run()]);
console.log("Measured", Object.keys(profiles).length);
if (Object.keys(profiles).length < 10)
  throw Error("Too few successful measurements");
await writeFile(
  "src/projects/profiles.json",
  JSON.stringify(Object.fromEntries(Object.entries(profiles).sort()), null, 2) +
    "\n",
);
