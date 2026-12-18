import editorial from "./editorial.json" with { type: "json" };
import type { Territory } from "./agents.ts";

function tokens(s: string) {
  return new Set(
    s
      .toLowerCase()
      .match(/[\p{L}\p{N}]{4,}/gu)
      ?.filter(
        (w) =>
          ![
            "from",
            "with",
            "that",
            "this",
            "their",
            "into",
            "brand",
            "design",
            "identity",
          ].includes(w),
      ) || [],
  );
}
function overlap(a: string, b: string) {
  const x = tokens(a),
    y = tokens(b);
  return (
    [...x].filter((w) => y.has(w)).length /
    Math.max(1, Math.min(x.size, y.size))
  );
}
function hash(v: string) {
  let h = 0;
  for (const c of v) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  return (h % 1009) / 1009;
}
// Alternate editorial, type and identity references with measured category matches.
export function referencesFor(
  query: string,
  base: string[],
  skip: string[] = [],
) {
  const excluded = new Set(skip);
  const rank = editorial
    .filter((v) => !excluded.has(v.url))
    .map((v) => ({
      ...v,
      weight:
        overlap(v.name, query) * 100 + hash(query + v.url) + v.entropy / 20,
    }))
    .sort((a, b) => b.weight - a.weight);
  const picks = new Map<string, string>();
  for (const v of rank) if (!picks.has(v.library)) picks.set(v.library, v.url);
  return [
    ...new Set([
      ...picks.values(),
      ...base.filter((s) => !excluded.has(s)),
      ...rank.map((v) => v.url),
    ]),
  ].slice(0, 8);
}
const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");
function distance(a: Territory, b: Territory) {
  if (
    a.medium === b.medium ||
    a.motive === b.motive ||
    norm(a.subject) === norm(b.subject) ||
    norm(a.promise) === norm(b.promise)
  )
    return -Infinity;
  return (
    1 -
    0.55 * overlap(a.promise, b.promise) -
    0.45 * overlap(a.subject, b.subject)
  );
}
// Evaluate all 220 triples. A high individual fit cannot override a duplicate premise.
export function shortlist(choices: Territory[]) {
  let best: Territory[] = [];
  let high = -Infinity;
  for (let i = 0; i < choices.length; i++)
    for (let j = i + 1; j < choices.length; j++)
      for (let k = j + 1; k < choices.length; k++) {
        const group = [choices[i], choices[j], choices[k]];
        const [a, b, c] = group;
        const spread = [distance(a, b), distance(a, c), distance(b, c)];
        const score =
          group.reduce((v, t) => v + t.fit, 0) +
          60 * Math.min(...spread) +
          15 * spread.reduce((s, n) => s + n, 0);
        if (score > high) {
          high = score;
          best = group;
        }
      }
  if (!best.length)
    throw Error(
      "The strategies were too similar. Stopped before image generation.",
    );
  return best;
}

// A revised slot must remain compatible even if the other originals win their rematches.
export function replacementSet(
  pool: Territory[],
  originals: Territory[],
  slots: number[],
) {
  const result = originals.slice();
  const ranked = pool.slice().sort((a, b) => b.fit - a.fit);
  for (const i of slots) {
    const candidate = ranked.find(
      (t) =>
        originals.every((o, k) =>
          k === i
            ? norm(t.subject) !== norm(o.subject)
            : Number.isFinite(distance(o, t)),
        ) && result.every((o, k) => k === i || Number.isFinite(distance(o, t))),
    );
    if (candidate) result[i] = candidate;
  }
  return result;
}
