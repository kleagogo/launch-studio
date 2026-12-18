import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { Agent, ProxyAgent, fetch } from "undici";
import { load } from "cheerio";

export function publicUrl(raw: string) {
  const u = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
  if (
    u.protocol !== "https:" ||
    u.port ||
    u.username ||
    u.password ||
    !u.hostname.includes(".") ||
    isIP(u.hostname) ||
    u.hostname.endsWith(".local") ||
    u.hostname.endsWith(".localhost")
  )
    throw Error("Use a public HTTPS domain.");
  u.hash = "";
  return u;
}
export function publicIP(address: string) {
  return ipaddr.process(address).range() === "unicast";
}
export function repoName(raw: string) {
  const slug = raw
    .trim()
    .replace(/^https:\/\/github\.com\//i, "")
    .replace(/\/$/, "")
    .replace(/\.git$/, "");
  if (!/^[a-z0-9-]+\/[a-z0-9_-][a-z0-9._-]*$/i.test(slug))
    throw Error("Use github.com/owner/repository or owner/repository.");
  return slug;
}
async function read(url: string) {
  return (await readBytes(url)).toString("utf8");
}
async function readBytes(
  url: string,
  redirects = 2,
  picture = false,
): Promise<Buffer> {
  const u = publicUrl(url);
  const addresses = await lookup(u.hostname, { all: true, family: 4 });
  if (!addresses.length || !addresses.every((a) => publicIP(a.address)))
    throw Error("Public sites only");
  // Managed Cloud egress uses its HTTPS proxy. On direct connections pin the validated address.
  const dispatcher = process.env.HTTPS_PROXY
    ? new ProxyAgent(process.env.HTTPS_PROXY)
    : new Agent({
        connect: {
          family: 4,
          lookup: (_host, _opts, cb) => cb(null, addresses[0].address, 4),
        },
      });
  try {
    const r = await fetch(u, {
      dispatcher,
      signal: AbortSignal.timeout(9000),
      redirect: "manual",
      headers: { "user-agent": "LaunchStudio/1.0 (public brand research)" },
    });
    if (
      r.status >= 300 &&
      r.status < 400 &&
      redirects > 0 &&
      r.headers.has("location")
    ) {
      await r.body?.cancel();
      return readBytes(
        new URL(r.headers.get("location")!, u).href,
        redirects - 1,
        picture,
      );
    }
    if (!r.ok || !r.body) throw Error("Source unavailable");
    if (
      picture &&
      !/^image\/(jpeg|webp|png|avif)/i.test(r.headers.get("content-type") || "")
    )
      throw Error("Not site artwork");
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const part of r.body) {
      total += part.byteLength;
      if (total > 2_500_000) throw Error("Source too large");
      chunks.push(Buffer.from(part));
    }
    return Buffer.concat(chunks);
  } finally {
    await dispatcher.destroy();
  }
}
const clean = (s = "") => s.replace(/\s+/g, " ").trim();
type SiteEvidence = {
  name: string;
  description: string;
  copy: string[];
  colors: string[];
  video: boolean;
  fonts?: string[];
  images?: string[];
  evidence?: string;
  hero?: string;
};
const unique = (strings: string[]) => [...new Set(strings.filter(Boolean))];

// Read evidence from the source document only. Never fetch URLs embedded by a page.
export function extractSite(html: string, pageUrl?: string): SiteEvidence {
  const $ = load(html);
  const css = [
    $("style").text(),
    ...Array.from($("[style]"), (el) => $(el).attr("style") || ""),
  ]
    .join(";")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const fonts = unique(
    Array.from(
      css.matchAll(
        /\bfont(?:-family\s*:\s*|\s*:[^;{}]{0,60}?\d(?:px|rem|em|%)(?:\s*\/\s*[.\w%]+)?\s+)([^,;{}]+)/gi,
      ),
      (m) => clean(m[1]).replace(/["']/g, ""),
    ).filter(
      (f) =>
        !/^inherit$|^initial$|^var\(|^unset$|^revert$|^!|^url\(/i.test(f) &&
        f.length < 70,
    ),
  ).slice(0, 6);
  const theme = $('meta[name="theme-color"]').first().attr("content") || "";
  const accent = Array.from(
    css.matchAll(/--[\w-]*(?:accent|brand|primary)\s*:\s*(#[\da-f]{3,6})\b/gi),
    (m) => m[1],
  ).slice(0, 1);
  const palette = unique(
    Array.from(
      [theme, ...accent, css]
        .join(";")
        .matchAll(
          /#([\da-f]{6}|[\da-f]{3})\b|\brgb\(\s*(\d{1,3})[ ,]+(\d{1,3})[ ,]+(\d{1,3})\s*\)/gi,
        ),
      (m) => {
        if (m[1])
          return (
            "#" +
            (m[1].length === 3
              ? m[1].replace(/./g, "$&$&")
              : m[1]
            ).toLowerCase()
          );
        return (
          "#" +
          m
            .slice(2)
            .map((v) => Math.min(255, +v).toString(16).padStart(2, "0"))
            .join("")
        );
      },
    ),
  );
  const colors = palette.slice(0, 6);
  // Preserve a chromatic accent on neutral-heavy pages.
  const signature = palette.find((color) => {
    const rgb = color
      .slice(1)
      .match(/../g)!
      .map((x) => parseInt(x, 16));
    return Math.max(...rgb) - Math.min(...rgb) > 80;
  });
  if (signature && !colors.includes(signature)) colors[5] = signature;
  $(
    "script,style,noscript,nav,footer,template,svg,[hidden],[aria-hidden=true],[class*=testimonial],[class*=cookie],[class*=tweet],[class*=terminal-example]",
  ).remove();
  $("br").replaceWith(" ");
  const title = clean(
    $("title").first().text() || $('meta[property="og:title"]').attr("content"),
  );
  const parts = title
    .split(/\s*[|–—]\s*| - |: /)
    .filter((t) => t && !/^(home|welcome|official site|homepage)$/i.test(t));
  const domain = pageUrl
    ? publicUrl(pageUrl)
        .hostname.replace(/^www\./, "")
        .split(".")[0]
    : "";
  const name =
    parts.find(
      (t) =>
        domain &&
        t.toLowerCase().replace(/\W/g, "") === domain.replace(/\W/g, ""),
    ) ||
    $('meta[property="og:site_name"], meta[name="application-name"]')
      .first()
      .attr("content") ||
    parts.sort((a, b) => a.length - b.length)[0] ||
    domain;
  const hero = clean($("h1").first().text()).slice(0, 200);
  const lede = clean(
    $("h1").first().nextAll("p").first().text() ||
      $("[class*=hero] p,main p").first().text(),
  );
  const description =
    lede.length >= 35 && lede.length < 300
      ? lede
      : clean(
          $('meta[name="description"],meta[property="og:description"]')
            .first()
            .attr("content"),
        ) ||
        lede ||
        hero;
  const copy = unique(
    [
      hero,
      lede,
      ...Array.from($("h2,h3"), (e) => clean($(e).text())),
      ...Array.from($("h1,p"), (e) => clean($(e).text())),
    ].filter((t) => t.length >= 4 && t.length < 280),
  ).slice(0, 35);
  const images = unique(
    Array.from(
      $(
        'img,video[poster],meta[property="og:image"],meta[name="twitter:image"]',
      ),
      (el) => {
        const v = $(el);
        if (
          el.tagName === "img" &&
          [v.attr("width"), v.attr("height")].some(
            (s) => s && parseInt(s, 10) < 96,
          )
        )
          return "";
        const path =
          v.attr("data-src") ||
          v.attr("src") ||
          v.attr("poster") ||
          v.attr("content");
        if (
          !path ||
          path.length > 1800 ||
          /avatar|portrait|tracking|pixel\.gif|testimonial/i.test(path)
        )
          return "";
        try {
          return publicUrl(new URL(path, pageUrl).href).href;
        } catch {
          return "";
        }
      },
    ),
  ).slice(0, 8);
  return {
    name: clean(name).slice(0, 60),
    description: description.slice(0, 300),
    hero,
    copy,
    colors,
    fonts,
    images,
    video: $("video,iframe[src*='youtube'],iframe[src*='vimeo']").length > 0,
  };
}
export function extractGuide(config: string) {
  const prop = (key: string) =>
    config.match(new RegExp("\\b" + key + ':\\s*["\x27]([^"\x27]+)'))?.[1] ||
    "";
  return {
    name: prop("name"),
    tagline: prop("tagline"),
    colors: [...config.matchAll(/hex:\s*['"](#[0-9a-f]{6})['"]/gi)]
      .slice(0, 6)
      .map((m) => m[1]),
    voice:
      config
        .match(/['"]brand-voice['"]:\s*\{\s*body:\s*`([^`]+)`/)?.[1]
        ?.replaceAll("\\n", " ")
        .slice(0, 450) || "",
  };
}
async function github(raw: string) {
  const slug = repoName(raw);
  const base = "https://api.github.com/repos/" + slug;
  const commits = JSON.parse(await read(base + "/commits?per_page=5")) as {
    sha: string;
    commit: { message: string };
  }[];
  const sha = commits[0].sha;
  if (!/^[a-f0-9]{40}$/.test(sha)) throw Error("Missing revision");
  const file = (path: string) =>
    read(
      "https://raw.githubusercontent.com/" + slug + "/" + sha + "/" + path,
    ).catch(() => "");
  const [readme, guide, description] = await Promise.all([
    file("README.md"),
    file("brand.config.ts"),
    read(base)
      .then((s) => String(JSON.parse(s).description || ""))
      .catch(() => ""),
  ]);
  const summary = clean(
    description ||
      readme
        .replace(/<[^>]*>/g, " ")
        .replace(/!?\[[^\]]*\]\([^)]*\)/g, " ")
        .split(/^## /m)[0]
        .replace(/^# .*/m, ""),
  ).slice(0, 340);
  return {
    slug,
    sha,
    summary,
    guide: extractGuide(guide),
    changes: commits.map((c) => ({
      sha: c.sha,
      title: c.commit.message.split("\n")[0].slice(0, 130),
    })),
  };
}
export async function inspect(site: string, repo: string) {
  const [web, code] = await Promise.allSettled([
    site
      ? read(site).then((html) => extractSite(html, publicUrl(site).href))
      : null,
    repo ? github(repo) : null,
  ]);
  return {
    site: web.status === "fulfilled" ? web.value : null,
    repo: code.status === "fulfilled" ? code.value : null,
    errors: [
      ...(web.status === "rejected"
        ? ["Could not read the public website. Paste the product copy instead."]
        : []),
      ...(code.status === "rejected"
        ? [
            "Could not read the public repository. Check the URL or paste release notes.",
          ]
        : []),
    ],
  };
}

// Optional, co-origin site evidence. The same address and size limits apply as to HTML.
export async function sitePicture(site: string, images: string[]) {
  const origin = publicUrl(site).origin;
  const candidates = images
    .filter((url) => new URL(url).origin === origin)
    .slice(0, 3);
  if (!candidates.length) return;
  const { default: sharp } = await import("sharp");
  const pics = await Promise.allSettled(
    candidates.map(async (url) => {
      const bytes = await readBytes(url, 0, true);
      const im = sharp(bytes, { limitInputPixels: 10000000 });
      const info = await im.metadata();
      if (Math.min(info.width, info.height) < 180) throw Error();
      return (
        "data:image/jpeg;base64," +
        (
          await im
            .resize(900, 760, { fit: "inside", withoutEnlargement: true })
            .flatten({ background: "white" })
            .jpeg({ quality: 85 })
            .toBuffer()
        ).toString("base64")
      );
    }),
  );
  return pics.find((v) => v.status === "fulfilled")?.value;
}
