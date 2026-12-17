import type { Project } from "./director";

// These are suggested directions, not additional product claims. Never infer
// customer results, pricing or numerical evidence from a testimonial.
type Lens = {
  test: RegExp;
  audience: string;
  problem: string;
  subject: string;
  name: string;
  ground: string;
  accent: string;
  why: string;
};

const lenses: Lens[] = [
  {
    test: /\b(plants?|gardeners?|gardening|watering|seedlings?)\b/i,
    audience: "Home gardeners",
    problem: "Which plants need water today?",
    subject: "plant care",
    name: "Greenhouse",
    ground: "#16332a",
    accent: "#dbf289",
    why: "Pair a leaf green ground with a bright accent for the next care task.",
  },
  {
    test: /\b(invoic(?:es?|ing)|payments?|budgets?|payroll|bookkeeping|accounting)\b/i,
    audience: "People managing business finances",
    problem: "Which numbers need attention today?",
    subject: "your numbers",
    name: "Ledger",
    ground: "#072f29",
    accent: "#a7f3cf",
    why: "Set one verified number in mint. Align the supporting details like entries in a ledger.",
  },
  {
    test: /\b(bookings?|appointments?|scheduling|calendars?|reservations?)\b/i,
    audience: "People coordinating schedules",
    problem: "Which time works for everyone?",
    subject: "the calendar",
    name: "Open slot",
    ground: "#20204a",
    accent: "#d0c4ff",
    why: "Frame an open time slot in lavender. Keep the date legible at phone size.",
  },
  {
    test: /\b(build tool|web framework|developer[s]?|debug\w*|APIs?|deployment|compiler|frontend|codebase|SDKs?|review software)\b/i,
    audience: "Software developers",
    problem: "What slows down the next release?",
    subject: "the build",
    name: "Terminal",
    ground: "#0b182c",
    accent: "#64deff",
    why: "Show the command and its output together. Reserve cyan for the changed line.",
  },
  {
    test: /\b(students?|teachers?|courses?|lessons?|tutors?|education|classrooms?)\b/i,
    audience: "Learners and educators",
    problem: "What makes the next lesson stick?",
    subject: "the next lesson",
    name: "Margin notes",
    ground: "#fffae5",
    accent: "#383cc4",
    why: "Give one concrete example a full page and mark the important step in blue.",
  },
  {
    test: /\b(meals?|kitchen|baker\w*|recipes?|coffee|restaurant|grocer\w*|cook\w*)\b/i,
    audience: "People who care about food",
    problem: "What belongs on the table today?",
    subject: "the menu",
    name: "Sunday table",
    ground: "#fff1da",
    accent: "#932704",
    why: "Use a warm paper ground and a single close crop to show texture and ingredients.",
  },
  {
    test: /\b(fitness|workouts?|runners?|cycling|health|wellness|therapy|sleep|meditation)\b/i,
    audience: "People building a daily routine",
    problem: "How do you make a routine last?",
    subject: "your routine",
    name: "Cadence",
    ground: "#e7f5ec",
    accent: "#07523f",
    why: "Use a quiet green field with generous space around a single daily action.",
  },
  {
    test: /\b(marketing|campaigns?|outbound|distribution|leads?|prospects?|sales)\b/i,
    audience: "Founders and marketing teams",
    problem: "Where will the next customer come from?",
    subject: "your next campaign",
    name: "Dispatch",
    ground: "#fff6ee",
    accent: "#9c3e1c",
    why: "Lead with a founder's question in warm ink. Show the actual outreach or offer alongside it.",
  },
  {
    test: /\b(brand|logo|designers?|typography|creative|studio|photograph\w*)\b/i,
    audience: "Creative teams",
    problem: "Which detail makes the work recognizable?",
    subject: "the work",
    name: "Contact sheet",
    ground: "#1e1724",
    accent: "#ffa0cc",
    why: "Use an oversized detail and a small caption. Let the original work carry the color.",
  },
];
const neutral: Lens = {
  test: /.*/,
  audience: "",
  problem: "",
  subject: "",
  name: "First edition",
  ground: "#fff9f0",
  accent: "#183da7",
  why: "Start with a short promise in deep blue. Let one real product detail explain it.",
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const clean = (s: string) =>
  s
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
const ten = (p: Project) =>
  /^https?:\/\/(?:www\.)?10x\.ing(?:[/?#]|$)/i.test(p.url) ||
  /^10x\.ing$/i.test(p.brand);
function lens(p: Project) {
  for (const field of [p.hook, p.feature, p.audience, p.notes.slice(0, 600)]) {
    const match = lenses.find((l) => l.test.test(field));
    if (match) return match;
  }
  return neutral;
}
function topic(p: Project) {
  const words =
    (p.feature || p.hook || p.notes)
      .replace(/https?:\/\/\S+/g, "")
      .match(/[\p{L}\p{M}][\p{L}\p{M}-]*/gu) || [];
  return words
    .filter(
      (w) =>
        !/^(a|an|the|of|to|for|and|my|your|our|is|that|with|on|in|app|tool|product|platform|idea|lets?|helps?|you|people|their|new|about|want|build|create|make|this|simple|manage|track|when|how|where|why|them|they|who)$/i.test(
          w,
        ),
    )
    .slice(0, 2)
    .join(" ");
}
export function strategize(p: Project): Project {
  const v = { ...p };
  if (ten(p)) {
    if (!v.brand || /^10x\.ing(?:\s*\|.*)?$/i.test(v.brand))
      v.brand = "10X.ing";
    if (
      !v.feature ||
      /workspace for researching|^I will personally build AI marketing/i.test(
        v.feature,
      )
    )
      v.feature =
        "A marketing co-founder builds AI marketing systems on your infrastructure.";
    if (
      !v.hook ||
      /workspace for researching|^10x your (distribution|marketing)/i.test(
        v.hook,
      )
    )
      v.hook = "A marketing co-founder. Your infrastructure.";
    if (!v.audience || /^(researching|your business)/i.test(v.audience))
      v.audience = "Founders looking for a new marketing channel";
    v.problem ||=
      "Who builds the next marketing channel while you build the product?";
    if (!v.result || /^(I will personally|\$|\d)/i.test(v.result))
      v.result = "Run your marketing system on infrastructure you control.";
    if (v.next === "Learn more" || v.next === "Try it")
      v.next = "Explore the marketing partnership";
    if (v.ground === "#161a22") v.ground = "#ffffff";
    if (v.accent === "#ff6036") v.accent = "#a64826";
    return v;
  }
  const l = lens(v);
  const name =
    l.name === "Greenhouse"
      ? "Sprig"
      : topic(v).split(" ").map(capital).join(" ");
  if (!v.brand || v.brand === v.feature.slice(0, 30))
    v.brand = name || "First Draft";
  if (
    !v.audience ||
    /^(creating|making|researching|building|managing|tracking|organizing|planning)\b/i.test(
      v.audience,
    )
  )
    v.audience = l.audience;
  const goal = v.feature.match(/\bso (?:you|they|we) can ([^.!?]+)/i)?.[1];
  const task = v.feature.match(
    /\b(?:to |(?:you|them) )?((?:find|choose|compare|plan|learn|organize|send|track|pay|book|discover|manage|build|design|edit|prepare|grow|cook|share|record|review|explore|save|schedule|collect|sell)\b[^.!?]{2,70}?)(?=\s+(?:without|so|for)\b|[.!?]|$)/i,
  )?.[1];
  if (
    l.name === "Greenhouse" &&
    /water/i.test(v.feature) &&
    /gardeners|their plants/i.test(v.hook)
  ) {
    v.hook = "Which plant needs water today?";
    v.result = "Keep track of watering days.";
  }
  v.result ||= goal ? capital(goal) + "." : task ? capital(task) + "." : "";
  v.problem ||= l.problem || (task ? "How do you " + task + " today?" : "");
  if (!v.hook || (v.hook === v.feature && v.hook.length > 60))
    v.hook = v.result || v.problem || v.feature || v.brand;
  if (v.ground === "#161a22" && v.accent === "#ff6036") {
    v.ground = l.ground;
    v.accent = l.accent;
  }
  return v;
}

type Territory = Pick<Lens, "name" | "ground" | "accent" | "why"> & {
  tone: Project["tone"];
};
export function territories(p: Project): Territory[] {
  const { name, ground, accent, why } = lens(p);
  return [
    { name, ground, accent, why, tone: "Direct" },
    {
      name: "Field journal",
      ground: "#f6eddb",
      accent: "#753048",
      tone: "Founder",
      why:
        "Tell the origin of " +
        p.brand +
        " in the founder's voice. Open with the specific frustration behind the product.",
    },
    {
      name: "After hours",
      ground: "#131321",
      accent: "#ecff68",
      tone: "Conversational",
      why:
        "Use a single bright question on charcoal. Follow with " +
        (p.screens.length
          ? "a close view of the product."
          : p.metric
            ? "one verified figure."
            : "the action you want readers to take."),
    },
  ];
}

const editorial: Record<string, string[]> = {
  Greenhouse: [
    "Which plant needs water today?",
    "A little less guesswork at the windowsill.",
    "One watering day at a time.",
  ],
  Ledger: [
    "Which line needs a second look?",
    "Where does the money go?",
    "What changed since last month?",
  ],
  "Open slot": [
    "Does Tuesday still work?",
    "One time. Two calendars.",
    "The gap between ‘when?’ and ‘booked’.",
  ],
  Terminal: [
    "What happens between save and ship?",
    "The work behind the next release.",
    "Follow a change from the first line.",
  ],
  "Margin notes": [
    "The lesson after the lesson.",
    "What will you remember tomorrow?",
    "Start with one good question.",
  ],
  "Sunday table": [
    "What are we having today?",
    "A seat at the table.",
    "The story behind the first bite.",
  ],
  Cadence: [
    "What gets you back tomorrow?",
    "A routine for real life.",
    "Start where you are.",
  ],
  Dispatch: [
    "Who needs to hear this today?",
    "Before you hit send.",
    "How will they find you?",
  ],
  "Contact sheet": [
    "Which detail makes it yours?",
    "What survives the final edit?",
    "Show the work behind the work.",
  ],
};

export function pitches(p: Project): string[] {
  const { brand: b, hook, problem, result, feature, audience } = p;
  const subject = lens(p).subject || topic(p) || b;
  const focus = clean(subject),
    who = clean(audience);
  const specific = ten(p)
    ? [
        "Who owns your marketing machine?",
        "You build the product. Who builds distribution?",
        "A co-founder for the marketing side.",
        "Your infrastructure. Your marketing engine.",
        "What if your next hire built a channel?",
        "A new channel starts with a builder.",
        "The machinery behind the outreach.",
        "Who’s hiring for the work you do?",
        "From a hiring signal to a first conversation.",
        "Marketing systems with a human at the helm.",
      ]
    : p.eye
      ? [
          "Which final is final?",
          "One logo. Three “finals.”",
          "Still sending attachments?",
          "Send the hub. Skip the ZIP.",
          "The printer needs a logo. Which one?",
          "The link you sent last week still works.",
        ]
      : editorial[lens(p).name] || [];
  const candidates = [
    hook,
    ...specific,
    problem,
    result,
    feature,
    p.metric && !p.metric.includes("=") ? p.metric : "",
    who && "For " + who + ".",
    who && "A note for " + who + ".",
    "What gets in the way of " + focus + "?",
    capital(focus) + ", up close.",
    "A closer look at " + b + ".",
    "Where does " + focus + " begin?",
    (p.kind === "idea" ? "Why I’m exploring " : "Why we built ") + b + ".",
    "How " + b + " works.",
    "What would you change about " + focus + "?",
    b + " in practice.",
    "Inside " + b + ".",
    "What comes after " + focus + "?",
    "One question about " + focus + ".",
    "What if we rethought " + focus + "?",
    "The story behind " + b + ".",
    b + " for the first time.",
    "A day with " + b + ".",
    "Meet " + b + ".",
    "What is " + b + "?",
    "Why " + b + "?",
    "A guide to " + b + ".",
    "Start with " + b + ".",
    "The idea behind " + b + ".",
  ];
  const unique = new Map<string, string>();
  for (const line of candidates) {
    const key = clean(line).toLowerCase();
    if (!key || unique.has(key) || /https?:\/\/|[<>]|\$\d/.test(line)) continue;
    unique.set(key, line.trim());
    if (unique.size === 20) break;
  }
  return [...unique.values()]
    .map((s, i) => ({
      s,
      score:
        i +
        (s.length > 70 ? 20 : 0) +
        (s.length > 50 ? 4 : 0) +
        (s === hook ? -50 : 0),
    }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 10)
    .map(({ s }) => s);
}
