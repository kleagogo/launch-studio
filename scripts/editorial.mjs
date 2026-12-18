// Store only public article and listing-image URLs and visual measurements.
import { load } from "cheerio";
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";
const studies = [],
  queue = [];
for (const [host, library, path, cdn] of [
  ["bpando.org", "BP&O", /^\/20\d\d\//, "bpando.org"],
  [
    "the-brandidentity.com",
    "The Brand Identity",
    /^\/project\//,
    "fls-a308a4a0-40a0-4df8-8dbb-117b4b947e86.laravel.cloud",
  ],
  ["fontsinuse.com", "Fonts In Use", /^\/uses\//, "assets.fontsinuse.com"],
]) {
  const origin = "https://" + host + "/";
  const $ = load(
    process.argv[2]
      ? await readFile(process.argv[2] + "/" + host + ".html")
      : await fetch(origin).then((r) => r.text()),
  );
  const seen = new Set();
  for (const image of $("img")) {
    const href = $(image).closest("a").attr("href");
    const src =
      $(image).attr("src") ||
      $(image)
        .closest("picture")
        .find("source")
        .first()
        .attr("srcset")
        ?.split(" ")[0];
    if (!href || !src) continue;
    const page = new URL(href, origin),
      thumb = new URL(src, origin);
    if (
      page.origin !== new URL(origin).origin ||
      !path.test(page.pathname) ||
      thumb.protocol !== "https:" ||
      thumb.host !== cdn ||
      seen.has(page.href)
    )
      continue;
    seen.add(page.href);
    const name = page.pathname
      .split("/")
      .filter(Boolean)
      .pop()
      .replaceAll("-", " ")
      .trim();
    queue.push({ url: page.href, library, name, thumb: thumb.href });
    if (seen.size === 18) break;
  }
}
async function worker() {
  while (queue.length) {
    const entry = queue.shift();
    try {
      const res = await fetch(entry.thumb, {
        signal: AbortSignal.timeout(9000),
        redirect: "error",
      });
      if (
        !res.ok ||
        !res.headers.get("content-type")?.startsWith("image/") ||
        Number(res.headers.get("content-length")) > 4e6
      )
        continue;
      const bytes = await res.arrayBuffer();
      if (bytes.byteLength > 4e6) continue;
      const im = sharp(bytes, { limitInputPixels: 1e7 });
      const { width, height } = await im.metadata();
      if (Math.min(width, height) < 96) continue;
      const { dominant, entropy } = await im.stats();
      const base =
        "#" +
        [dominant.r, dominant.g, dominant.b]
          .map((n) => n.toString(16).padStart(2, "0"))
          .join("");
      studies.push({ ...entry, base, entropy: Math.round(entropy * 10) / 10 });
    } catch {}
  }
}
await Promise.all(Array.from({ length: 5 }, worker));
if (new Set(studies.map((s) => s.library)).size < 2)
  throw Error("Insufficient sources");
console.log(
  studies.reduce(
    (r, s) => ({ ...r, [s.library]: (r[s.library] || 0) + 1 }),
    {},
  ),
);
await writeFile(
  "src/projects/editorial.json",
  JSON.stringify(
    studies.sort((a, b) => a.url.localeCompare(b.url)),
    null,
    2,
  ) + "\n",
);
