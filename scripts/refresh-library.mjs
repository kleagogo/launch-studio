// Public link metadata only. Never fetch detail pages, paid records, or artwork.
import { load } from "cheerio";
import { readFile, writeFile } from "node:fs/promises";
const sources = [
  ["Rebrand", "www.rebrand.gallery", /^\/(rebrand|shots)\//],
  ["Curated", "www.curated.design", /^\/sites\/s\//],
  ["SaaSFrame", "www.saasframe.io", /^\/(saas|categories)\//],
  ["Lapa Ninja", "www.lapa.ninja", /^\/(post|category)\/[a-z0-9]/],
  ["Design Spells", "www.designspells.com", /^\/spells\//],
  ["Design System Hunt", "www.designsystemhunt.com", /^\/ds\//],
  ["Siteinspire", "www.siteinspire.com", /^\/websites\/category\//],
  ["Branding Style Guides", "brandingstyleguides.com", /^\/guide\/[a-z0-9]/],
  ["Mobbin", "mobbin.com", /^\/(discover|explore|customers\/[a-z-]+)$/],
];
const rows = [];
for (const [library, host, match] of sources) {
  const origin = "https://" + host;
  const html = process.argv[2]
    ? await readFile(process.argv[2] + "/" + host, "utf8")
    : await fetch(origin, { signal: AbortSignal.timeout(20000) }).then((r) => {
        if (!r.ok) throw Error(library + " " + r.status);
        return r.text();
      });
  const $ = load(html);
  const links = new Map();
  for (const a of $("a[href]").get()) {
    let u;
    try {
      u = new URL(a.attribs.href, origin);
    } catch {
      continue;
    }
    if (
      u.origin !== origin ||
      !match.test(u.pathname) ||
      u.search ||
      u.hash ||
      u.username ||
      u.password
    )
      continue;
    let name = $(a).text().trim().split("\n")[0].replace(/\s+/g, " ");
    if (library === "Design Spells")
      name = $(a).find("img").attr("alt") || name;
    if (
      !name ||
      name === "Open in new tab" ||
      name.length > 110 ||
      library === "Lapa Ninja"
    )
      name = u.pathname.split("/").filter(Boolean).pop().replaceAll("-", " ");
    if (library === "Siteinspire") name = name.replace(/[0-9,]+$/, "");
    if (library === "Mobbin")
      name = u.pathname.startsWith("/customers/")
        ? u.pathname.split("/").pop() + " · customer story"
        : u.pathname.slice(1);
    name = name.trim();
    if (/^\d+$/.test(name)) continue;
    if (!links.has(u.href) || name.length < links.get(u.href).length)
      links.set(u.href, name);
  }
  if (!links.size) throw Error("Missing public links for " + library);
  console.log(library, links.size);
  for (const [url, name] of links) rows.push({ library, name, url });
}
await writeFile(
  "src/projects/library.json",
  JSON.stringify(rows, null, 2) + "\n",
);
