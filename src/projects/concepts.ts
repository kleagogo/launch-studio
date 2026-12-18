import type { Project } from "./director";

// A brief describes the material for a story. Each row moves from the
// customer's situation, to a concrete detail, to a line that can stand alone.
type Brief = Project & {
  direction?: string;
  rationale?: string;
  stage?: "solo" | "company";
  goal?: string;
};
type Category = {
  match: RegExp;
  names: string;
  palette: string;
  scenes: string[];
};
const categories: Category[] = [
  {
    match: /\b10x\.ing\b|marketing co[- ]founder/i,
    names: "Relay House|Signal Yard|First Reply",
    palette: "fff5ec 9a3815 211511 ffad8c ef5622 25130e",
    scenes: [
      "Who builds the next channel?|You built the product. Now what?|A marketing partner at the table.",
      "A hiring post can be a lead.|Who’s already looking for your work?|Start with a sign of demand.",
      "Your system. Your infrastructure.|Put distribution on the team.|Build the channel you’ll own.",
    ],
  },
  {
    match: /\bpitho\b|brand (?:assets?|hub)|logo versions?/i,
    names: "Current Edition|One Mark|Signoff",
    palette: "edf1e9 253a29 080c12 8cff2e b6fd46 14200e",
    scenes: [
      "The printer needs a logo.|Somewhere in last month’s email…|Which file goes to print?",
      "Follow one file from studio to client.|Where does the new logo live?|The handoff, up close.",
      "Final. Final 2. Final, really.|One link. The current file.|Retire the attachment.",
    ],
  },
  {
    match: /\bvite(?:js)?\b|dev server|frontend|build tool|bundler/i,
    names: "After Save|Quickdraw|Build Club",
    palette: "f3eeff 5235be 19142f b6adff ffee66 30236a",
    scenes: [
      "How long is the gap after save?|Hold on to the idea.|Stay in the middle of making.",
      "Follow one edit to the browser.|Inside a front-end build.|From source file to page.",
      "Write. Save. See.|Give the web a head start.|Build for the browser.",
    ],
  },
  {
    match:
      /\bcalendly\b|bookings?|scheduling|appointment|calendar|meeting times?/i,
    names: "Common Hour|Open Slot|Whenworks",
    palette: "f3f5ff 1e4fd3 101f48 83deff 224fce f3feff",
    scenes: [
      "Does Tuesday still work?|Two calendars walk into an inbox.|The longest part of the meeting?",
      "Find the overlap.|Where do our weeks line up?|One opening on a busy day.",
      "Pick a time.|Less ‘when?’. More ‘see you then’.|Let’s put a date on it.",
    ],
  },
  {
    match:
      /garden|horticultur|plant care|seedlings?|grow (?:herbs|food|vegetables)|houseplants?|watering/i,
    names: "Little Plot|Root Notes|Sprig",
    palette: "fff2d6 32623b 103d2b c8f28b d1ef55 153f27",
    scenes: [
      "What will grow here?|A patch of sun is a beginning.|Start with a single pot.",
      "Read the leaves.|What does this plant need today?|Look a little closer at the soil.",
      "Make room for green.|Small space. New growth.|Get your hands in the dirt.",
    ],
  },
  {
    match: /\bstripe\b|payments?|checkout|billing|merchant/i,
    names: "Tender House|Paypath|Cleared",
    palette: "f2f2ff 4d37bf 19183b 85cbff 5135df fcf7ff",
    scenes: [
      "The moment a shopper says yes.|What happens after ‘Buy’?|The last step in the sale.",
      "Follow a payment.|A closer look at checkout.|Where does the money go?",
      "Ready to take payments?|Make checkout count.|From cart to paid.",
    ],
  },
  {
    match:
      /\blinear\b|issue track|tickets?|project management|product development|roadmap|sprints?/i,
    names: "Workstream|Threadline|Shipday",
    palette: "f5f2ee 41386d 141421 b5afff b5afff 1d1b3c",
    scenes: [
      "Where did that idea go?|Monday starts with a backlog.|What deserves the next sprint?",
      "Trace an issue to release.|One project. Many moving parts.|What’s blocking the next step?",
      "Decide what ships.|Give the work a direction.|Get the team on one page.",
    ],
  },
  {
    match:
      /beauty|skincare|skin care|hair care|makeup|serum|cosmetic|lipstick|fragrance|moisturi/i,
    names: "Soft Hour|Petal Study|Bare Form",
    palette: "fff0ed 8e3545 4c1625 ffcebc f6a3bd 49192e",
    scenes: [
      "A moment at the mirror.|What belongs on your shelf?|The quiet part of getting ready.",
      "Up close with the texture.|Start with the details.|Look beyond the label.",
      "Your ritual. Your rules.|Make a little time for you.|Beauty at your pace.",
    ],
  },
  {
    match:
      /recipe|food|meals?|dinner|baking|baker|restaurant|caf[eé]|coffee|kitchen|grocery|cook/i,
    names: "Long Table|Kitchen Index|Pinch",
    palette: "fff1d2 962a16 382018 ffb675 f04929 2c1400",
    scenes: [
      "What’s for dinner?|A seat at the table.|It starts in the kitchen.",
      "One ingredient at a time.|A closer look at the plate.|What goes into the first bite?",
      "Bring an appetite.|Pass the good stuff.|Time to eat.",
    ],
  },
  {
    match: /invoic|bookkeep|accounting|expense|budget|freelance finance/i,
    names: "Last Friday|Tally Notes|Sum Up",
    palette: "f2f0e2 124d41 083329 7effc6 bbf575 163427",
    scenes: [
      "The work is done. Is the money in?|What changed since last month?|Time to check the numbers.",
      "Read between the line items.|Where did it all go?|One entry at a time.",
      "Know where you stand.|Make the numbers add up.|A clear end to the month.",
    ],
  },
  {
    match:
      /fitness|running|runner|gym|workout|habit|exercise|training|health|wellness/i,
    names: "Daybreak|Pace Notes|Rep Club",
    palette: "f4f4e3 235044 102f32 7eeabd ddff4a 172d29",
    scenes: [
      "What gets you back tomorrow?|The hardest day is day two.|A little time for yourself.",
      "See the rhythm of a week.|What makes a habit stick?|One day at a time.",
      "Start where you are.|Find your pace.|Show up again.",
    ],
  },
  {
    match: /teach|educat|student|learning|lessons?|course|tutor|classroom/i,
    names: "Bright Margin|Lesson Lab|Aha Club",
    palette: "fff6d5 3344bb 121f3a 84d5f7 ffe234 311f59",
    scenes: [
      "What will you remember tomorrow?|The moment it clicks.|Start with a good question.",
      "Follow one idea.|Look at the example again.|What comes after the lesson?",
      "Stay curious.|Try it yourself.|Ask one more question.",
    ],
  },
  {
    match: /campaign|outreach|marketing|sales|prospects?|distribution/i,
    names: "Post House|Signal Map|First Call",
    palette: "fff0db 9d4115 212039 ffd188 fc7034 241a19",
    scenes: [
      "Where’s the next customer?|A message worth opening.|What would make them stop?",
      "Trace the first conversation.|Who needs this today?|Start with one customer.",
      "Give the idea an audience.|Make the first move.|Before you hit send.",
    ],
  },
];
const clean = (s: string) =>
  s
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
function profile(p: Brief): Category {
  const context = [
    p.url,
    p.brand,
    p.feature,
    p.notes?.slice(0, 400),
    p.audience,
  ];
  for (const field of context) {
    const c = field && categories.find((v) => v.match.test(field));
    if (c) return c;
  }
  const task = clean(p.feature || p.notes || "")
    .replace(/https?:\/\/\S+/g, "")
    .split(/[.!?\n]/)[0];
  const terms =
    task
      .match(/[\p{L}][\p{L}-]+/gu)
      ?.filter(
        (s) =>
          !/^(i|an?|with|for|to|the|of|in|your|and|their|that|from|want|helps?|lets?|track|make|app|tool|product|people|users|can|online|new|simple|manage|create|build|is|it|you|platform|my|our|we|need|use|this|they|easy|service)$/i.test(
            s,
          ),
      ) || [];
  const noun = terms.slice(0, 2).join(" ") || "the idea";
  const stem = cap(terms[0] || "First");
  return {
    match: /.*/,
    names: stem + " House|" + stem + " Lab|" + stem + " Club",
    palette: "fff3dc 86341d 1e1835 ffa4ca ffce38 262335",
    scenes: [
      "A closer look at " +
        noun +
        ".|Where does " +
        noun +
        " begin?|The story behind " +
        noun +
        ".",
      "How does it work?|One detail at a time.|Inside " + noun + ".",
      cap(noun) +
        ", in focus.|A fresh take on " +
        noun +
        ".|Think again about " +
        noun +
        ".",
    ],
  };
}
const goals: Record<string, string[]> = {
  "Test demand": [
    "Would you use this?",
    "How do you handle this today?",
    "What would you change?",
  ],
  "Find early users": [
    "Want to try it early?",
    "Reply to help test it.",
    "Be an early tester.",
  ],
  "Launch a product": [
    "Meet the product.",
    "See how it works.",
    "Take a first look.",
  ],
  "Announce a feature": [
    "See what’s new.",
    "Explore the feature.",
    "Try the new workflow.",
  ],
  "Drive adoption": [
    "Take a closer look.",
    "Try it on your next project.",
    "Give it a try.",
  ],
};
const treatments = [
  ["The opening scene", "The human angle", "In the wild"],
  ["Under the surface", "The working parts", "A closer look"],
  ["In three beats", "The punchline", "Big type, one idea"],
];
export function directions(input: Project, round: number): Project[] {
  const p: Brief = input;
  const idx = Math.max(0, Math.floor(round) || 0);
  const c = profile(p),
    names = c.names.split("|"),
    colors = c.palette.split(" ");
  const solo = p.stage === "solo" || (!p.stage && p.kind === "idea");
  const goal = p.goal || (solo ? "Test demand" : "Launch a product");
  const generated = names.some(
    (name) => p.brand === name || p.brand.startsWith(name + " "),
  );
  const supplied =
    !generated &&
    p.brand &&
    !/^(?:first draft|new project|untitled|my product|your brand)$/i.test(
      p.brand,
    )
      ? p.brand
      : "";
  const subject = clean(p.feature).split(/[.!?]\s/)[0];
  const output: Brief[] = [];
  for (let route = 0; route < 3; route++) {
    const k = (idx + route) % 3;
    const proposed = names[k];
    const brand =
      supplied ||
      (idx < 3
        ? proposed
        : proposed + " " + ["Works", "Co.", "Studio"][Math.floor(idx / 3) % 3]);
    const lines = c.scenes[route].split("|");
    const first = lines[idx % 3];
    const hook =
      idx < 3
        ? first
        : [
            brand + ". " + first,
            first + " Meet " + brand + ".",
            first + " From " + brand + ".",
          ][Math.floor(idx / 3) % 3];
    const extra = lines[(idx + 1) % 3];
    const feature = subject && subject.length <= 60 ? cap(subject) + "." : "";
    const story = [hook, extra, lines[(idx + 2) % 3]];
    if (feature && feature !== hook && feature !== extra && route === 1)
      story[1] = feature;
    if (goal === "Launch a product") story[2] = "Meet " + brand + ".";
    if (goal === "Announce a feature")
      story[2] =
        feature && story[1] !== feature
          ? feature
          : "What’s new in " + brand + "?";
    if (goal === "Find early users") story[2] = "Help shape " + brand + ".";
    if (goal === "Test demand" && !story[2].endsWith("?"))
      story[2] = "Would you try " + brand + "?";
    const angle = [
      "Start with the customer's situation. Use one image to set the scene before introducing " +
        brand +
        ".",
      "Make the process visible in a single illustration. Show the step behind the promise.",
      "Give each line a beat. End on the one action you want readers to take.",
    ][route];
    const next = (goals[goal] || goals["Launch a product"])[k];
    output.push({
      ...p,
      brand,
      route,
      angle: 0,
      hook,
      headlines: story,
      goal,
      next,
      direction: treatments[route][idx % 3],
      rationale:
        angle +
        " " +
        (solo
          ? "Speak in your own voice."
          : "Keep the company voice consistent."),
      typeface: [
        ["Georgia", "Onest", "Arial"],
        ["monospace", "Arial", "Onest"],
        ["Onest", "Arial", "Georgia"],
      ][route][idx % 3],
      tone: solo ? "Founder" : route === 0 ? "Conversational" : "Direct",
      accent: "#" + colors[k * 2 + 1],
      ground: "#" + colors[k * 2],
    });
  }
  return output;
}
const join = (parts: string[], separator: string) => {
  const seen = new Set<string>();
  return parts
    .filter((s) => {
      const id = clean(s).toLowerCase();
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .join(separator);
};
export function caption(input: Project, i: number, f: number): string {
  if (input.posts?.[f * 3 + i]) return input.posts[f * 3 + i].caption;
  const p: Brief = input;
  const title = p.headlines?.[i] || p.hook || p.brand;
  const solo = p.stage === "solo" || (!p.stage && p.kind === "idea");
  const subject = clean(p.feature);
  const detail = subject ? cap(subject) + "." : "";
  const intro = solo
    ? (p.kind === "idea" ? "I’m exploring " : "I’m building ") + p.brand + "."
    : p.goal === "Announce a feature"
      ? "New in " + p.brand + "."
      : p.brand;
  const body = [p.problem, detail, p.result][i] || detail;
  const ask = p.next;
  const link = /^https?:\/\//i.test(p.url) ? p.url : "";
  if (f === 1) {
    const parts = [title];
    for (const line of [p.brand, body, ask, link]) {
      if (
        !line ||
        parts.some((s) => s.toLowerCase().includes(line.toLowerCase()))
      )
        continue;
      if (Array.from(join([...parts, line], " ")).length <= 265)
        parts.push(line);
    }
    return Array.from(parts.join(" ")).slice(0, 280).join("");
  }
  if (f === 2)
    return join([title, intro, body, detail, p.result, ask, link], "\n\n");
  if (f === 3) return join([title, body, detail, ask], " ");
  return join([title, body, p.brand, ask, link], "\n\n");
}
