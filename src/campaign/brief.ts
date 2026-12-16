import type { inspect } from "./source.server";
export type Sources = Awaited<ReturnType<typeof inspect>>;
export type Plan = {
  kind: "idea" | "product";
  brand: string;
  audience: string;
  problem: string;
  feature: string;
  result: string;
  hook: string;
  next: string;
  url: string;
  tone: "Direct" | "Conversational" | "Founder";
  accent: string;
  ground: string;
  evidence: string;
  shipped: boolean;
  scene: "version" | "section" | "original";
};
export const empty: Plan = {
  kind: "product",
  brand: "",
  audience: "",
  problem: "",
  feature: "",
  result: "",
  hook: "",
  next: "Try it",
  url: "",
  tone: "Direct",
  accent: "#ff6036",
  ground: "#161a22",
  evidence: "",
  shipped: false,
  scene: "original",
};
export const versions: Plan = {
  ...empty,
  brand: "Pitho",
  audience: "Agency designers handing off a brand",
  problem:
    "The printer needs a logo. Your client has three files called “final.”",
  feature: "Mark the approved logo as current in Pitho.",
  result: "Your client gets the right file from the link you already sent.",
  hook: "The file changes. The link stays.",
  next: "Create your brand hub",
  url: "https://pitho.io",
  ground: "#080c12",
  accent: "#8cff2e",
  scene: "version",
  evidence:
    "https://github.com/kleagogo/brandportal/blob/c6336785942670dd975ab31a212994d1559db6a6/app/components/hub/AssetsSection.tsx#L541-L551",
};
export const sections: Plan = {
  ...versions,
  problem:
    "A client needs the logo. You send a link, then a second message explaining where to click.",
  feature: "Link straight to the Logo section of a Pitho hub.",
  result: "Your client lands on the files they asked for.",
  hook: "Send the logo link. Skip the directions.",
  next: "Open the Logo section",
  url: "https://app.pitho.io/demo?section=logo",
  scene: "section",
  evidence:
    "https://github.com/kleagogo/brandportal/commit/21490123727c978ad375b84f1e879ee0f691ab29",
};
export const idea: Plan = {
  ...empty,
  kind: "idea",
  tone: "Founder",
  next: "Tell me how you handle this today.",
};
export const sample: Plan = {
  ...idea,
  brand: "Due Note",
  audience: "Freelance designers",
  problem: "A client is two weeks late paying an invoice. What do you write?",
  feature: "A tool that drafts a polite reminder from an overdue invoice.",
  result: "Spend less time rewriting the same awkward email.",
  hook: "The hardest line to write comes after the invoice.",
};
const sentence = (s: string) => s.trim().replace(/([^.!?”])$/, "$1.");
const first = (s: string) => s.split(/(?<=[.!?])\s+/)[0];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
// Only suggest a specific angle when the input contains both the job and its context.
export function suggestAngle(text: string, audience: string) {
  if (
    /invoice|payment/i.test(text) &&
    /remind|follow.?up|overdue|chasing|collect/i.test(text)
  ) {
    return {
      hook: "The invoice was easy. The follow-up is harder.",
      problem:
        "Payment is overdue. How do you follow up without sounding pushy?",
      result: "Spend less time finding the right words for a payment reminder.",
    };
  }
  if (
    /logo|brand asset/i.test(text) &&
    /version|approved|current/i.test(text)
  ) {
    return {
      hook: "Which file goes to print?",
      problem:
        "The client has several files and needs to know which one to use.",
      result: "Make it clear which version is approved.",
    };
  }
  const goal = text
    .match(/\bso (?:they|you|we|[\w ]+?) can ([^.!?]+)/i)?.[1]
    ?.trim();
  const friction = text.match(/\bwithout ([^.!?]+)/i)?.[1]?.trim();
  const start = audience
    ? text.toLowerCase().indexOf(audience.toLowerCase())
    : -1;
  const action =
    start >= 0
      ? text
          .slice(start + audience.length)
          .trim()
          .replace(/^(?:who (?:want|need) to |to )/i, "")
          .split(/\s+(?:without|so (?:they|you|we) can)\s+|[.!?]/i)[0]
          .trim()
      : "";
  const verb =
    /^(?:collect|track|manage|create|send|find|organise|organize|save|build|share|write|plan|book|review|edit|schedule|design|publish|prepare|sell|compare|choose|automate)\b/i.test(
      action,
    );
  return {
    hook: verb ? sentence(cap(action)) : goal ? sentence(cap(goal)) : "",
    problem: verb
      ? "How do you " + action + " today?"
      : friction
        ? "How much time goes into " + friction + "?"
        : "",
    result: goal
      ? sentence(cap(goal))
      : friction && verb
        ? sentence(cap(action) + " without " + friction)
        : "",
  };
}

export function infer(
  input: string,
  kind: Plan["kind"],
  data?: Sources,
  url = "",
): Plan {
  const { site, repo } = data || {};
  const name = repo?.guide.name || site?.name || repo?.slug.split("/")[1] || "";
  const lines = input
    .trim()
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const field = (key: string) =>
    lines
      .find((l) => l.toLowerCase().startsWith(key + ":"))
      ?.split(":")
      .slice(1)
      .join(":")
      .trim() || "";
  const plain = lines.filter((l) => !/^\w+:/.test(l)).join(" ");
  const text =
    plain || site?.description || repo?.summary || site?.copy[0] || "";
  const parts = text.split(/(?<=[.!?])\s+/);
  const audience =
    field("audience") ||
    text.match(
      /\b(?:for|helps?)\s+([^.,!?]{3,48}?)(?=\s+(?:who|to|with|that|collect|track|manage|create|send|find|organise|save|build|share|write|plan|book|review|edit|schedule|design|publish|prepare|sell|compare|choose|automate)\b|[.,!?]|$)/i,
    )?.[1] ||
    "";
  const colors = repo?.guide.colors.length
    ? repo.guide.colors
    : site?.colors || [];
  const ground = colors.find(
    (c) =>
      parseInt(c.slice(1, 3), 16) < 80 &&
      parseInt(c.slice(3, 5), 16) < 80 &&
      parseInt(c.slice(5), 16) < 80,
  );
  const accent = colors.find((c) => {
    const rgb = c
      .slice(1)
      .match(/../g)!
      .map((x) => parseInt(x, 16));
    return Math.max(...rgb) - Math.min(...rgb) > 80;
  });
  const feature = field("feature") || parts[0] || "";
  const suggestion = suggestAngle(text || feature, audience);
  return {
    ...(kind === "idea" ? idea : empty),
    brand: (field("brand") || name).slice(0, 40),
    audience,
    feature: feature.slice(0, 220),
    problem: (field("problem") || suggestion.problem).slice(0, 240),
    result: (field("result") || parts[1] || suggestion.result).slice(0, 240),
    hook: (
      field("headline") ||
      suggestion.hook ||
      site?.copy[0] ||
      repo?.guide.tagline ||
      feature
    ).slice(0, 110),
    url: url && !/^https?:/.test(url) ? "https://" + url : url,
    accent: accent || empty.accent,
    ground: ground || empty.ground,
    evidence: repo
      ? "https://github.com/" + repo.slug + "/tree/" + repo.sha
      : "",
    next:
      field("cta") ||
      (kind === "idea"
        ? idea.next
        : url
          ? "Learn more"
          : "What would you like to see next?"),
  };
}
export const channels = ["LinkedIn", "X", "Instagram", "Changelog"] as const;
export type Channel = (typeof channels)[number];
export function compose(p: Plan): Record<Channel, string> {
  const join = (...s: string[]) => [...new Set(s.filter(Boolean))].join("\n\n");
  const intro =
    p.kind === "idea"
      ? "I’m exploring " +
        (p.brand || "an idea") +
        (p.audience ? " for " + p.audience : "") +
        "."
      : p.tone === "Founder"
        ? "I built " + p.brand + (p.audience ? " for " + p.audience : "") + "."
        : p.tone === "Conversational" && p.audience
          ? "A question for " + p.audience + "."
          : "";
  const problem = sentence(p.problem),
    feature = sentence(p.feature),
    result = sentence(p.result),
    hook = sentence(p.hook);
  const cta = [p.next, p.url].filter(Boolean).join(" → ");
  const description =
    p.kind === "idea" && result ? "The goal is simple. " + result : result;
  const linked = join(
    intro,
    problem,
    feature,
    description,
    hook !== feature ? hook : "",
    cta,
  );
  const short = join(
    p.kind === "idea"
      ? "Idea in progress" + (p.brand ? " · " + p.brand : "")
      : p.brand,
    hook !== feature ? hook : "",
    feature,
    p.url || p.next,
  );
  const ig = join(
    p.kind === "idea" ? "Concept · " + (p.brand || "Work in progress") : "",
    hook,
    problem,
    feature,
    description,
    cta,
  );
  const changelog =
    p.kind === "idea" || !p.shipped
      ? ""
      : join(p.brand + " · " + first(p.hook), feature, result, p.url);
  return { LinkedIn: linked, X: short, Instagram: ig, Changelog: changelog };
}
export function warnings(p: Plan, copy: Record<Channel, string>) {
  const flags = [];
  if (!p.problem || !p.result)
    flags.push(
      "Add a customer problem and outcome to make the value concrete.",
    );
  if (!p.audience) flags.push("Choose who should care about this.");
  if (Array.from(copy.X).length > 280)
    flags.push("Shorten the X draft to 280 characters or fewer.");
  if (
    /\b(full history|unlimited (?:versions|history))\b/i.test(
      Object.values(copy).join(" "),
    ) &&
    p.brand.toLowerCase() === "pitho"
  )
    flags.push(
      "Check retention. The reviewed Pitho code keeps three versions.",
    );
  if (p.kind === "product" && !p.evidence)
    flags.push("Add a source for the feature before publishing.");
  return flags;
}
