import type { Study } from "../studio/catalog";
import type { Project } from "./director";
import { territories } from "./strategy";
import index from "./visual-index.json";
const lists: Record<string, string[]> = index;
const subjects: [RegExp, string][] = [
  [/\b(eye|focus|lens|vision)\b/i, "focus"],
  [/\b(moon|night|star|space)\b/i, "night"],
  [/\b(crowd|community|social network)\b/i, "community"],
  [/\b(hotel|travel|trip|journey|holiday)\b/i, "travel"],
  [/\b(architecture|interior|real estate|construction)\b/i, "architecture"],
  [/\b(flights?|airline|birds?)\b/i, "flight"],
  [/\b(sea|ocean|waves|water)\b/i, "water"],
  [/\b(fabric|textile|paper|texture)\b/i, "texture"],
  [/\b(handmade|artisan|craft)\b/i, "craft"],
  [/\b(growth|grow|plant)\b/i, "growth"],
  [/\b(signals?|radio|outreach)\b/i, "signal"],
];
const rgb = (s: string) =>
  [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export const distance = (a: string, b: string) =>
  rgb(a).reduce((sum, x, i) => sum + Math.abs(x - rgb(b)[i]), 0);
export function retrieve(p: Project, studies: Study[], route: string) {
  const lens = territories(p)[0].name;
  const subject = p.eye
    ? "focus"
    : subjects.find(([re]) =>
        re.test([p.feature, p.hook, p.result].join(" ")),
      )?.[1] || lens;
  const ranks = (name: string) =>
    new Map(lists[name]?.map((id, i) => [id, (75 - i) / 75]));
  const theme = ranks(subject),
    composition = ranks(route),
    category = ranks(lens);
  const scored = studies
    .filter((s) => theme.has(s.id) || category.has(s.id))
    .map((s) => {
      const colorDistance =
        Math.min(...s.colors.map((x) => distance(x, p.accent))) +
        Math.min(...s.colors.map((x) => distance(x, p.ground)));
      return {
        s,
        score:
          (theme.get(s.id) || 0) * 0.42 +
          (composition.get(s.id) || 0) * 0.2 +
          (category.get(s.id) || 0) * 0.2 -
          colorDistance / 1800 +
          (s.detail === "quiet" && p.mode < 2 ? 0.04 : 0),
      };
    })
    .sort((a, b) => b.score - a.score);
  return { match: scored[0]?.s, subject };
}
