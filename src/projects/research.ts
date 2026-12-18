import type { Project } from "./director";
import catalog from "./library.json" with { type: "json" };
import profiles from "./profiles.json" with { type: "json" };
import { intent } from "./intent.ts";

type Listing = (typeof catalog)[number];
type Analysis = { base: string; accent: string; detail: number; focus: string };
const measured: Record<string, Analysis> = profiles;
export type Finding = Listing & {
  visual?: Analysis;
  why: string;
  fresh: boolean;
  weight: number;
};
export type Research = {
  terms: string[];
  pool: number;
  shortlist: Finding[];
  routes: {
    name: string;
    reason: string;
    risk: string;
    story: string[];
    references: Finding[];
    fit: number;
  }[];
  suggested: number;
};
export type Feed = { checked: string[]; list: Listing[] };
const feeds = [
  ["Rebrand", "www.rebrand.gallery", "rebrand"],
  ["Branding Style Guides", "brandingstyleguides.com", "guide"],
  ["Curated", "www.curated.design", "sites/s"],
];
export function parseFeed(n: number, body: string): Listing[] {
  const [library, host, dir] = feeds[n];
  const output = new Map<string, Listing>();
  for (const m of body
    .slice(0, 250000)
    .replace(/!\[[^\]\n]*\]\([^)\n]+\)/g, "")
    .matchAll(/\[([^\[\]\n]{1,125})\]\((https:\/\/[^\s)"]+)/g)) {
    let u: URL;
    try {
      u = new URL(m[2]);
    } catch {
      continue;
    }
    if (
      u.host.replace(/^www\./, "") !== host.replace(/^www\./, "") ||
      u.username ||
      u.password ||
      !u.pathname.startsWith("/" + dir + "/")
    )
      continue;
    const slug = u.pathname.slice(dir.length + 2).replace(/\/$/, "");
    if (!/^[a-z0-9_-]+$/i.test(slug)) continue;
    const name =
      library === "Rebrand" && m[1] === "Open in new tab"
        ? slug.replace(/-[0-9]{4}$/, "").replaceAll("-", " ")
        : m[1]
            .split("#")
            .pop()!
            .trim()
            .replace(/\s+\d{4}\s+\d+ pages?$/i, "");
    if (!name || name.length > 80 || /[<>]/.test(name)) continue;
    const url = "https://" + host + u.pathname;
    output.set(url, { library, url, name });
  }
  return [...output.values()].slice(0, 80);
}
export async function refresh(signal: AbortSignal): Promise<Feed> {
  const result = await Promise.all(
    feeds.map(async ([, host], n) => {
      try {
        const r = await fetch("https://r.jina.ai/https://" + host + "/", {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.any([signal, AbortSignal.timeout(9500)]),
        });
        return r.ok ? parseFeed(n, await r.text()) : [];
      } catch {
        return [];
      }
    }),
  );
  return {
    checked: result.flatMap((rows, n) => (rows.length ? [feeds[n][0]] : [])),
    list: result.flat(),
  };
}
// Category associations used for retrieval only. They are never presented as visual observations.
const tags: [RegExp, string][] = [
  [
    /marketing|agency|outreach|distribution|growth|ads\b/i,
    "mailchimp owner resend remote helloasso customer email",
  ],
  [
    /frontend|developer|build tool|compiler|api\b|software/i,
    "github docker ibm blueprint cloudscape subframe resend",
  ],
  [
    /brand|logo|asset|designer|typography/i,
    "figma adobe canva trust guidelines packaging editorial",
  ],
  [
    /garden|plant|watering|botanic|soil|nature/i,
    "plnty farmtech ghia aquarium calendar lifestyle illustration",
  ],
  [
    /payment|finance|bank|security|invoice|wallet/i,
    "visa caixa standard bank aave trust trustpilot",
  ],
  [
    /bookings?|scheduling|calendar|meeting|time slot/i,
    "calendar notion chengyu remote translink",
  ],
  [
    /food|coffee|restaurant|drink|beauty|skincare|shop/i,
    "ghia burger owner foods shopify packaging pric",
  ],
  [
    /game|education|student|learning|kids|course/i,
    "tetris sudoku school university tonies",
  ],
  [
    /fitness|health|wellness|therapy|exercise|sport/i,
    "lululemon espn streak maxima health",
  ],
  [
    /music|sound|record|podcast|audio/i,
    "amazon music apple discord broadcast ipod",
  ],
  [
    /travel|transport|flight|delivery|logistic/i,
    "greenland translink inflight planes logistic",
  ],
];
function words(s: string) {
  return (
    s
      .toLowerCase()
      .match(/[\p{L}\p{N}]{3,}/gu)
      ?.filter(
        (w) =>
          ![
            "the",
            "for",
            "and",
            "you",
            "your",
            "that",
            "with",
            "from",
            "this",
            "app",
            "their",
            "they",
            "use",
            "can",
            "new",
            "more",
          ].includes(w),
      ) || []
  );
}
function hash(s: string) {
  let n = 0;
  for (const ch of s) n = (31 * n + ch.charCodeAt(0)) >>> 0;
  return (n % 997) / 997;
}
function lum(s: string) {
  return [0.2126, 0.7152, 0.0722].reduce(
    (v, a, i) => v + a * parseInt(s.slice(i * 2 + 1, i * 2 + 3), 16),
    0,
  );
}
export function research(p: Project, feed: Feed, round = 0): Research {
  const plan = intent(p);
  const brief = [p.feature, p.audience, p.problem, p.result, p.brand].join(" ");
  const related = tags
    .filter(([re]) => re.test(brief))
    .map(([, s]) => s)
    .join(" ");
  const important = new Set(words(brief)),
    terms = new Set(words(plan.terms.join(" ") + " " + related));
  const fresh = new Set(feed.list.map((s) => s.url));
  const all = new Map([...feed.list, ...catalog].map((v) => [v.url, v]));
  const rows = [...all.values()]
    .map((v) => {
      const visual = measured[v.url];
      const tokens = [...new Set(words(v.name))];
      const direct = tokens.filter((w) => important.has(w)),
        match = tokens.filter((w) => terms.has(w));
      const pinned = Object.hasOwn(p.board || {}, v.url);
      const weight =
        (pinned ? 40 : 0) +
        Math.min(3, direct.length) * 5 +
        Math.min(3, match.length) * 4 +
        (visual ? 3 : 0) +
        (fresh.has(v.url) ? 0.5 : 0) +
        hash(p.feature + v.url + round);
      return {
        ...v,
        visual,
        fresh: fresh.has(v.url),
        weight,
        why: pinned
          ? "Saved by you"
          : direct.length
            ? "Brief match · " + direct.join(", ")
            : match.length
              ? "Related search · " + match.join(", ")
              : visual
                ? "Cross-category visual study"
                : "Cross-category lead",
      };
    })
    .sort((a, b) => b.weight - a.weight);
  const shortlist: Finding[] = [];
  const counts = new Map<string, number>();
  for (const v of rows) {
    const n = counts.get(v.library) || 0;
    if (n >= 9) continue;
    shortlist.push(v);
    counts.set(v.library, n + 1);
    if (shortlist.length === 40) break;
  }
  const used = new Set<string>();
  const routes = plan.routes.map((route, i) => {
    const preferred = [
      ["Branding Style Guides", "Curated", "Lapa Ninja"],
      ["Design System Hunt", "SaaSFrame", "Design Spells"],
      ["Rebrand", "Siteinspire", "Design Spells"],
    ][i];
    const ranked = shortlist
      .filter((v) => !used.has(v.url))
      .map((v) => {
        const a = v.visual;
        const style = a
          ? i === 0
            ? Number(a.focus !== "center") * 2
            : i === 1
              ? Math.min(4, a.detail / 9)
              : Math.abs(lum(a.base) - lum(a.accent)) / 70
          : 0;
        return {
          ...v,
          weight:
            v.weight +
            (preferred.includes(v.library) ? 4 : 0) +
            style +
            hash(v.url + round + i) * 2,
        };
      })
      .sort((a, b) => b.weight - a.weight);
    const first = ranked.find((v) => v.visual) || ranked[0];
    const second =
      ranked.find((v) => v.library !== first.library && v.visual) ||
      ranked.find((v) => v.library !== first.library)!;
    const references = [first, second];
    for (const v of references) used.add(v.url);
    const fit =
      (p.screens.length && i === 1 ? 10 : 0) +
      (p.kind === "idea" && i === 0 ? 7 : 0) +
      (p.goal === "Test demand" && i === 2 ? 3 : 0) +
      (p.goal === "Announce a feature" && i === 1 ? 6 : 0) +
      Math.min(12, first.weight / 2);
    return { ...route, references, fit };
  });
  return {
    pool: all.size,
    terms: plan.terms,
    shortlist,
    routes,
    suggested: routes.reduce(
      (best, v, i) => (v.fit > routes[best].fit ? i : best),
      0,
    ),
  };
}
export function directFromResearch(
  p: Project,
  r: Research,
  pins: Record<string, boolean>,
  usePalette = true,
): Project {
  const route = r.routes[p.route],
    ref = route.references[0],
    a = ref.visual;
  const use = usePalette && !p.reference && a;
  const base = use && !pins.ground ? a.base : p.ground;
  const accent =
    use && !pins.accent && Math.abs(lum(a.accent) - lum(base)) > 72
      ? a.accent
      : p.accent;
  const treatment = a
    ? p.route === 0
      ? "Keep the strongest detail " +
        (a.focus === "center" ? "in the center" : "on the " + a.focus) +
        "."
      : p.route === 1
        ? a.detail > 18
          ? "Use a tight crop to isolate the working part."
          : "Give one interaction room to breathe."
        : "Use the light–dark contrast to isolate the key line."
    : "";
  return {
    ...p,
    ground: base,
    accent,
    direction: route.name,
    rationale: route.reason,
    focus: a?.focus,
    density: a?.detail,
    sources: route.references.map(
      (v) => v.name + " · " + v.library + " · " + v.url,
    ),
    story: route.story,
    method: treatment,
  };
}
