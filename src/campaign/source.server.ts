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
async function read(url: string, redirects = 2): Promise<string> {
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
      return read(new URL(r.headers.get("location")!, u).href, redirects - 1);
    }
    if (!r.ok || !r.body) throw Error("Source unavailable");
    const chunks: Buffer[] = [];
    let total = 0;
    for await (const part of r.body) {
      total += part.byteLength;
      if (total > 2_500_000) throw Error("Source too large");
      chunks.push(Buffer.from(part));
    }
    return Buffer.concat(chunks).toString("utf8");
  } finally {
    await dispatcher.destroy();
  }
}
const clean = (s = "") => s.replace(/\s+/g, " ").trim();
export function extractSite(html: string) {
  const $ = load(html);
  $("script,style,noscript,nav,footer,template").remove();
  const title = clean($("title").first().text());
  const name =
    $('meta[property="og:site_name"]').attr("content") ||
    title.split(/ [|–—-] /).sort((a, b) => a.length - b.length)[0];
  const description = clean(
    $('meta[name="description"],meta[property="og:description"]')
      .first()
      .attr("content"),
  );
  const copy = [
    ...new Set(
      $("h1,h2,h3,p")
        .toArray()
        .map((e) => clean($(e).text()))
        .filter((t) => t.length >= 9 && t.length < 280),
    ),
  ];
  const colors = [
    ...new Set(
      [
        $('meta[name="theme-color"]').attr("content"),
        ...Array.from(
          $("[style]"),
          (el) =>
            $(el)
              .attr("style")
              ?.match(/#[a-f0-9]{6}\b/i)?.[0],
        ),
      ].filter((s): s is string => !!s && /^#[a-f0-9]{6}$/i.test(s)),
    ),
  ];
  return {
    name: clean(name).slice(0, 60),
    description: description.slice(0, 300),
    copy: copy.slice(0, 35),
    colors: colors.slice(0, 6),
    video: $("video").length > 0,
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
    site ? read(publicUrl(site).href).then(extractSite) : null,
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
