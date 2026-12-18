import type { Project } from "./director";

type Route = { name: string; reason: string; risk: string; story: string[] };
type Intent = { terms: string[]; routes: Route[] };
type Theme = {
  match: RegExp;
  terms: string[];
  object: string;
  tension: string;
  action: string;
  caution: string;
  sequence: [string, string, string];
  words: [string, string, string];
};

// Use terms present in the local brand catalog. Descriptions are proposed
// creative treatments, never evidence that a product has shipped a capability.
const themes: Theme[] = [
  {
    match: /10x\.ing|marketing co[- ]founder|distribution channel|outreach/i,
    terms: ["marketing", "mailchimp", "agency", "artificial intelligence"],
    object: "The first conversation",
    tension:
      "A founder can build a product and still have no one to show it to.",
    action: "Trace a hiring signal to a relevant prospect and a first message.",
    caution:
      "A lead is not a booked call. Leave testimonial revenue out of the promise.",
    sequence: [
      "A company is hiring",
      "Find the relevant need",
      "Draft the first approach",
    ],
    words: ["Product built.", "Channel missing.", "Who owns distribution?"],
  },
  {
    match: /pitho|brand assets?|brand hub|logo versions?/i,
    terms: ["Brand guidelines", "figma", "design tools", "logo"],
    object: "The wrong attachment",
    tension: "The printer has three files named final and a deadline.",
    action:
      "Follow one approved logo from a designer’s edit to a client’s link.",
    caution:
      "Do not imply that previously downloaded files update automatically.",
    sequence: [
      "Two competing files",
      "Mark the approved version",
      "Open the shared link",
    ],
    words: ["Final.", "Final again.", "Which goes to print?"],
  },
  {
    match: /garden|watering|houseplant|plant care|botanic|sprout|horticultur/i,
    terms: ["home living", "lifestyle", "illustration", "Plnty App"],
    object: "The windowsill",
    tension:
      "Two pots share a windowsill. They may need water on different days.",
    action: "Isolate one pot, its care interval and the next check.",
    caution:
      "A calendar reminder cannot measure moisture. Avoid a sensor or plant-health claim.",
    sequence: ["Choose a plant", "Mark its watering day", "Check the soil"],
    words: ["Water today?", "This one, maybe.", "Check each pot."],
  },
  {
    match:
      /vite(?:js)?\b|frontend|build tool|dev server|bundler|compiler|developer tool|\bsdk\b/i,
    terms: ["development tools", "open source", "Vercel", "docker"],
    object: "The pause after save",
    tension: "Waiting for a browser refresh breaks the rhythm of editing code.",
    action: "Connect one changed line to its visible effect in the browser.",
    caution:
      "Avoid stopwatch numbers unless the exact project and benchmark are documented.",
    sequence: ["Change one line", "Save the file", "Compare the preview"],
    words: ["Edit.", "Save.", "See what changed."],
  },
  {
    match: /\bstripe\b|payment|checkout|merchant|online sales/i,
    terms: ["fintech", "Visa", "ecommerce", "squareup"],
    object: "The last click",
    tension:
      "A shopper can choose the right item and still hesitate at checkout.",
    action:
      "Keep one order in view from the cart through payment confirmation.",
    caution:
      "Separate a successful payment from settlement. Hide card and customer details.",
    sequence: ["Review the cart", "Choose how to pay", "Look for confirmation"],
    words: ["Ready to buy.", "Ready to pay?", "Finish the checkout."],
  },
  {
    match: /calendly|booking|appointment|scheduling|calendar|meeting times?/i,
    terms: ["calendar", "productivity", "User Onboarding", "motion"],
    object: "The open hour",
    tension: "An hour marked free on one calendar may be full on the other.",
    action: "Overlay two schedules and hold on the first shared opening.",
    caution:
      "Label the time zone. Avoid showing a booking before someone confirms it.",
    sequence: ["Two schedules", "One shared opening", "Confirm a time"],
    words: ["Tuesday?", "Which time zone?", "Pick a time."],
  },
  {
    match:
      /\blinear\b|issue track|tickets?|project management|product development|roadmap|sprints?/i,
    terms: ["product management", "notion", "productivity", "dashboard"],
    object: "The stranded issue",
    tension:
      "A team can agree on a priority without knowing who moves it forward.",
    action: "Follow a single issue across triage, assignment and delivery.",
    caution: "A closed issue alone does not establish a production release.",
    sequence: ["Report an issue", "Choose an owner", "Check its status"],
    words: ["Reported.", "Assigned.", "Did it ship?"],
  },
  {
    match:
      /beauty|skincare|skin care|cosmetic|lipstick|fragrance|makeup|serum/i,
    terms: ["beauty", "packaging", "photography", "minimal"],
    object: "The mirror",
    tension: "A crowded shelf makes it hard to see where one new product fits.",
    action:
      "Pair the packaging with a close detail and its place in a routine.",
    caution: "Avoid simulated treatment results and unverified skin benefits.",
    sequence: ["The shelf", "A texture detail", "The application step"],
    words: ["On the shelf.", "In your hand.", "In your routine."],
  },
  {
    match:
      /coffee|kitchen|restaurant|meal|recipe|bak(?:er|ing)|food|dining|drink/i,
    terms: ["food drinks", "packaging", "photography", "owner"],
    object: "The first taste",
    tension:
      "A menu names a dish. Its texture gives people a reason to order it.",
    action: "Carry one ingredient through preparation to the serving shot.",
    caution:
      "Only show ingredients and serving sizes that match the actual offer.",
    sequence: ["One ingredient", "A detail in preparation", "Ready to serve"],
    words: ["Start fresh.", "Look closer.", "Take a bite."],
  },
  {
    match: /budget|invoice|accounting|bookkeep|payroll|expense|finance/i,
    terms: ["finance", "fintech", "dashboard", "caixa"],
    object: "The missing line",
    tension: "A useful total starts with knowing which entries it includes.",
    action: "Track a single entry from the document to its place in the total.",
    caution:
      "Label sample data and never substitute an estimate for a recorded amount.",
    sequence: ["Read one amount", "Locate the entry", "Reconcile the total"],
    words: ["What came in?", "What went out?", "What remains?"],
  },
  {
    match: /lesson|teach|school|education|student|learning|tutor/i,
    terms: ["education", "course", "book", "editorial"],
    object: "The first question",
    tension:
      "Reading an explanation and using it unaided are different moments.",
    action:
      "Take one example from the prompt to a learner’s attempt and feedback.",
    caution: "Do not claim a learning outcome from completion alone.",
    sequence: ["Ask a question", "Work an example", "Try it independently"],
    words: ["Read it.", "Try it.", "Can you explain it?"],
  },
  {
    match: /sleep|fitness|wellness|health|exercise|workout|habit|meditat/i,
    terms: ["wellness", "health fitness", "lululemon", "lifestyle"],
    object: "The second day",
    tension: "Making time tomorrow can be harder than starting today.",
    action:
      "Show the trigger, one manageable activity and a return to the routine.",
    caution: "Avoid guaranteed health outcomes and staged progress statistics.",
    sequence: ["Choose a time", "Take one small step", "Return tomorrow"],
    words: ["Start small.", "Pause.", "Come back."],
  },
  {
    match: /podcast|voice|music|recording|audio|sound/i,
    terms: ["music", "podcast", "ElevenLabs", "Spotify"],
    object: "The first listen",
    tension:
      "A listener decides whether to stay before the full track unfolds.",
    action:
      "Align a short audio excerpt with a visible change in its waveform.",
    caution:
      "Use cleared recordings. A decorative waveform cannot establish audio quality.",
    sequence: ["A quiet opening", "One audible change", "Play the excerpt"],
    words: ["Press play.", "Listen closely.", "Hear the difference?"],
  },
];
const trim = (text: string, n = 64) => {
  const s = text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[.!?]+$/, "");
  return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s;
};
function general(p: Project): Theme {
  const feature = trim(
    p.feature || p.hook || p.brand || "the proposed service",
  );
  const subject =
    trim(
      feature
        .replace(/^(?:an?|the|our|my)\s+/i, "")
        .split(/\s+(?:for|with|that|to)\s+/i)[0],
      38,
    ) || trim(p.brand || "the offer", 30);
  const problem = trim(p.problem || "");
  const result = trim(p.result || "");
  return {
    match: /.*/,
    terms: [
      p.screens?.length ? "User Onboarding" : "Editorial",
      p.kind === "idea" ? "prototype" : "Features Page",
      "illustration",
      "typography",
    ],
    object: "Inside “" + subject + "”",
    tension: problem
      ? "The opening question comes from the brief. “" + problem + "?”"
      : "The decision here is whether “" +
        feature +
        "” belongs in someone’s day.",
    action:
      "Show one way to use “" + feature + "” and the first visible change.",
    caution:
      "Keep “" +
      (result || feature) +
      "” framed as a proposal until the result is demonstrated.",
    sequence: [
      problem || "The current workaround",
      feature,
      result || "Check what changed",
    ],
    words: [subject + "?", "What changes?", result || feature],
  };
}
const goals: Record<string, string> = {
  "Test demand": "Ask how people handle it today.",
  "Find early users": "Invite a first test with a real example.",
  "Launch a product": "Introduce the product after the reveal.",
  "Announce a feature": "Isolate what changed in this release.",
  "Drive adoption": "End on a step a current user can try.",
};
export function intent(p: Project): Intent {
  const known = [p.url, p.brand, p.feature, p.audience]
    .map((field) => field && themes.find((t) => t.match.test(field)))
    .find((t): t is Theme => !!t);
  const t = known || general(p);
  const solo = p.stage === "solo" || (!p.stage && p.kind === "idea");
  const goal =
    goals[p.goal || ""] ||
    (solo ? goals["Test demand"] : goals["Drive adoption"]);
  const audience = trim(p.audience || "", 45);
  const screens = p.screens?.filter(Boolean).length || 0;
  const opening = solo
    ? "Tell it as a founder’s observation"
    : "Open on a customer’s decision";
  const feature = trim(p.feature || p.result || "", 54);
  const terms = [
    ...t.terms,
    screens ? "Dashboard" : "illustration",
    solo ? "coming soon" : "Brand guidelines",
    "typography",
  ];
  return {
    terms: [...new Set(terms)],
    routes: [
      {
        name: t.object,
        reason:
          t.tension +
          " " +
          opening +
          (audience ? " for " + audience : "") +
          ".",
        risk:
          "Keep the product visible. A scene about “" +
          t.sequence[0] +
          "” alone could sell the whole category.",
        story: [
          t.sequence[0],
          t.object,
          p.kind === "idea"
            ? "Ask about the current workaround"
            : t.sequence[2],
        ],
      },
      {
        name: t.sequence[1],
        reason:
          t.action +
          " " +
          (screens > 1
            ? "Cut between the supplied views at the same focal point."
            : screens === 1
              ? "Zoom from the supplied view into the relevant detail."
              : "Use an illustration and label it as a concept."),
        risk: t.caution,
        story: [...t.sequence],
      },
      {
        name: t.words[0],
        reason:
          "Pause after “" +
          t.words[0] +
          "” before revealing “" +
          t.words[2] +
          "” " +
          goal,
        risk: feature
          ? "Keep “" +
            feature +
            "” legible in the caption so the short line still explains the offer."
          : "Keep the final question on screen long enough to read.",
        story: [...t.words],
      },
    ],
  };
}
