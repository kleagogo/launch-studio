import type { Project } from "./director";

export type Reference = {
  id: string;
  name: string;
  url: string;
  technique: string;
  description: string;
  keywords: string[];
  ground: string;
  accent: string;
  face: string;
  route: number;
  opening: number;
};
// Original art direction based on public visual observations, not downloadable third-party assets.
export const sources: Reference[] = [
  {
    id: "label",
    name: "Ghia",
    url: "https://brandingstyleguides.com/guide/ghia/",
    technique: "Package label",
    description:
      "A restrained two-color label keeps the product name prominent. A small seal marks each chapter.",
    keywords: [
      "beverage",
      "food",
      "drink",
      "coffee",
      "gardener",
      "plant",
      "beauty",
      "wellness",
      "skincare",
      "bakery",
      "perfume",
      "tea",
    ],
    ground: "#641832",
    accent: "#f8caba",
    face: "Georgia",
    route: 0,
    opening: 6.8,
  },
  {
    id: "stage",
    name: "Owner",
    url: "https://www.rebrand.gallery/rebrand/owner",
    technique: "Stage lighting",
    description:
      "A luminous field frames one product reveal. The title appears before the light opens.",
    keywords: [
      "restaurant",
      "hotel",
      "retail",
      "shop",
      "launch",
      "creator",
      "marketplace",
      "commerce",
    ],
    ground: "#052415",
    accent: "#57f295",
    face: "Onest",
    route: 1,
    opening: 4.7,
  },
  {
    id: "ink",
    name: "Resend",
    url: "https://resend.com/",
    technique: "Quiet editorial",
    description:
      "A serif headline sits in open space. A fine trail of light leads toward the product.",
    keywords: [
      "email",
      "developer",
      "api",
      "code",
      "technical",
      "hosting",
      "frontend",
      "tooling",
      "software",
      "open source",
    ],
    ground: "#101013",
    accent: "#c1cdee",
    face: "Georgia",
    route: 0,
    opening: 7.1,
  },
  {
    id: "frame",
    name: "Notion Calendar",
    url: "https://www.notion.com/product/calendar",
    technique: "Floating tools",
    description:
      "Small signals orbit a clear product view and settle as the next action comes into focus.",
    keywords: [
      "calendar",
      "meeting",
      "booking",
      "schedule",
      "organize",
      "workflow",
      "notes",
      "planner",
      "productivity",
      "task",
    ],
    ground: "#faf8f3",
    accent: "#6540c8",
    face: "Onest",
    route: 1,
    opening: 5.4,
  },
  {
    id: "spot",
    name: "Mailchimp",
    url: "https://www.saasframe.io/saas/mailchimp",
    technique: "Campaign spotlight",
    description:
      "A warm highlight separates the customer action from the headline. A shifting field carries the color through the film.",
    keywords: [
      "audience",
      "marketing",
      "campaign",
      "newsletter",
      "outreach",
      "distribution",
      "sales",
      "subscribers",
      "community",
    ],
    ground: "#24221f",
    accent: "#ffdd44",
    face: "Georgia",
    route: 2,
    opening: 4.4,
  },
  {
    id: "signal",
    name: "Trust",
    url: "https://www.rebrand.gallery/rebrand/trust-2026",
    technique: "Single color reveal",
    description:
      "A single saturated field leaves the mark and one short statement in charge. A fast wipe moves between statements.",
    keywords: [
      "wallet",
      "payment",
      "security",
      "money",
      "finance",
      "identity",
      "brand",
      "bank",
      "checkout",
      "logo",
      "privacy",
    ],
    ground: "#172eda",
    accent: "#ffffff",
    face: "Onest",
    route: 2,
    opening: 3.5,
  },
];
export function suggest(p: Project) {
  const product = [p.brand, p.feature, p.audience, p.problem, p.result]
    .join(" ")
    .toLowerCase();
  return sources
    .map((s) => ({
      s,
      score: s.keywords.reduce(
        (n, k) => n + Number(new RegExp("\\b" + k, "i").test(product)),
        0,
      ),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.s;
}
export function applyReference(
  v: Project,
  s: Reference,
  keep: Record<string, boolean>,
) {
  return {
    ...v,
    reference: s.id,
    direction: v.brand + " / " + s.technique,
    rationale: s.description,
    credit: "Design study · " + s.name + " · " + s.url,
    ground: keep.ground ? v.ground : s.ground,
    accent: keep.accent ? v.accent : s.accent,
    typeface: keep.typeface ? v.typeface : s.face,
  };
}
