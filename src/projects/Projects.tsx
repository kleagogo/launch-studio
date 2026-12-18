import {
  research as runResearch,
  directFromResearch,
  refresh,
  type Feed,
} from "./research";
import { Evidence, SearchReport } from "./Findings";
import Library from "./Library";
import { applyReference, suggest, sources } from "./sources";
import { Palette } from "./Palette";
import cues from "./brand-cues.json";
import { directions, caption } from "./concepts";
import { render } from "./art";

import LaunchPack from "./LaunchPack";
import { zipSync, strToU8 } from "fflate";
import { Asterisk, ArrowUpRight, ArrowLeft, Check } from "lucide-react";
import research from "./taste.json";
import { strategize, territories } from "./strategy";

import ten from "./ten.json";
import { useEffect, useRef, useState } from "react";
import {
  compose,
  infer,
  versions,
  type Sources,
  type Plan,
} from "../campaign/brief";
import {
  concepts,
  formats,
  frame,
  line,
  media,
  modes,
  review,
  routes,
  technique,
  type Project,
} from "./director";

import Film from "./Film";
const defaults = {
  screens: [] as string[],
  logo: "",
  metric: "",
  eye: false,
  mode: 1,
  angle: 0,
  route: 0,
  notes: "",
};
const example: Project = {
  ...versions,
  ...defaults,
  eye: true,
  logo: "/project/logo.svg",
  screens: ["logo", "colors", "guidelines"].map(
    (s) => "/project/" + s + ".png",
  ),
};
const sample = strategize({
  ...versions,
  ...defaults,
  brand: ten.name,
  url: "https://10x.ing/",
  scene: "original",
  hook: ten.copy[0],
  feature: ten.description,
  ground: "#ffffff",
  accent: "#a64826",
  problem: "",
  result: "",
  audience: "",
  evidence: "https://10x.ing/",
  next: "See pricing",
  notes: "Saved homepage reading · 10x.ing\n" + ten.copy.join("\n"),
});
function read(file: File) {
  return new Promise<string>((ok, no) => {
    const reader = new FileReader();
    reader.onload = () => ok(String(reader.result));
    reader.onerror = no;
    reader.readAsDataURL(file);
  });
}
function Import({
  add,
  stage,
}: {
  add: (p: Project) => void;
  stage: "solo" | "company";
}) {
  const [message, set] = useState("");
  async function submit(form: FormData) {
    const field = (key: string) => String(form.get(key) || "").trim();
    const site = field("site"),
      repo = field("repo");
    let text = field("copy"),
      data: Sources | undefined;
    set("Reading sources…");
    try {
      if (site || repo) {
        const scan = (window as any).offlineScan || fetch;
        const response = await scan("/api/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            site,
            repo,
            reader: field("reader") === "on",
          }),
        });
        if (!response.ok) throw Error();
        data = (await response.json()) as Sources;
        if (
          !data.site &&
          !data.repo &&
          !text &&
          !(form.get("page") as File).size
        ) {
          set(data.errors.join(" ") || "Paste the website text to continue.");
          return;
        }
      }
      const html = form.get("page") as File;
      if (html.size) {
        const template = document.createElement("template");
        template.innerHTML = await html.text();
        const dom = template.content;
        text = [
          text,
          dom.querySelector("title")?.textContent,
          dom.querySelector("meta[name=description]")?.getAttribute("content"),
          ...Array.from(dom.querySelectorAll("h1,h2,p"))
            .slice(0, 12)
            .map((e) => e.textContent),
        ]
          .filter(Boolean)
          .join("\n");
      }
      if (!text && !site && !repo) {
        set("Add an idea, website or repository.");
        return;
      }
      const plan = infer(text, field("kind") as Plan["kind"], data, site);
      const copy = data?.site?.copy || [];
      if (!text && data?.site) {
        plan.feature = data.site.description || copy[1] || plan.feature;
        plan.hook = copy[0] || plan.hook;
        if (data.site.colors[0]?.toLowerCase() === "#ffffff")
          plan.ground = "#ffffff";
      }
      const repoName = data?.repo?.slug.split("/")[1];
      const title = copy
        .find(
          (s) =>
            repoName &&
            s.toLowerCase().startsWith(repoName.toLowerCase() + " "),
        )
        ?.split(" ")[0];
      if (!text && copy.length && !/10x\.ing/i.test(site)) {
        plan.result ||=
          copy.find(
            (s) =>
              s.length > 40 &&
              s.length < 150 &&
              s !== plan.feature &&
              s !== plan.hook,
          ) || "";
      }
      const host = site
        .replace(/^https?:\/\//i, "")
        .split(/[/?#]/)[0]
        .toLowerCase()
        .replace(/^www\./, "");
      const lookup: Record<string, { name: string; color?: string }> = cues;
      const cue = Object.hasOwn(lookup, host) ? lookup[host] : undefined;
      const brand =
        field("name") ||
        data?.repo?.guide.name ||
        cue?.name ||
        title ||
        plan.brand ||
        text.split(/[.\n]/)[0].slice(0, 30);
      if (!plan.hook) plan.hook = plan.feature || brand;
      if (!plan.url && data?.repo)
        plan.url = "https://github.com/" + data.repo.slug;
      const item = strategize({
        ...plan,
        ...defaults,
        images: data?.site?.images || [],
        brand,
        notes: [
          ...(data?.errors || []),
          cue
            ? "SVGL domain match · " +
              cue.name +
              (cue.color
                ? " · Simple Icons " + cue.color + " (suggested accent)"
                : "")
            : "",
          data?.site?.fonts?.join(", "),
          ...copy.slice(0, 5),
          data?.site?.description,
          data?.repo?.summary,
          ...(data?.repo?.changes.map((c) => c.title) || []),
          text,
        ]
          .filter(Boolean)
          .join("\n"),
      });
      const proposed = territories(item)[0];
      if (
        field("identity") === "new" ||
        (!data?.site?.colors.length && !data?.repo?.guide.colors.length)
      ) {
        item.ground = proposed.ground;
        item.accent = proposed.accent;
      }
      item.stage = stage;
      item.goal =
        field("goal") ||
        (item.kind === "idea"
          ? "Test demand"
          : stage === "solo"
            ? "Launch a product"
            : "Announce a feature");
      item.evidenceColors =
        data?.site?.colors || data?.repo?.guide.colors || [];
      if (cue?.color && !item.evidenceColors.length) {
        item.evidenceColors = [cue.color];
        item.accent = cue.color;
        item.ground =
          parseInt(cue.color.slice(1, 3), 16) < 145 ? "#faf9f6" : "#121319";
      }
      item.sourceFont = data?.site?.fonts?.[0];
      if (
        !field("name") &&
        !data?.site &&
        !data?.repo &&
        !/^brand:/im.test(text)
      )
        item.brand = "";
      if (item.kind === "idea") item.next = "Join the early list";
      const files = (form.getAll("screens") as File[])
        .filter((f) => f.size)
        .slice(0, 3);
      item.screens = await Promise.all(files.map(read));
      const logo = form.get("logo") as File;
      if (logo.size) item.logo = await read(logo);
      add(item);
    } catch {
      set("Could not read the source. Try pasted copy or saved HTML.");
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}
    >
      <h1>
        {stage === "solo"
          ? "What are you building?"
          : "What are you launching?"}
      </h1>
      <p>
        {stage === "solo"
          ? "Start with a sentence, a public link or a repository. No brand needed."
          : "Import your existing brand. Describe the specific feature or release in your notes."}
      </p>
      <div className="fields">
        <label>
          Product maturity
          <select
            name="kind"
            defaultValue={stage === "solo" ? "idea" : "product"}
          >
            <option value="idea">Early idea / pre-launch</option>
            <option value="product">Live product</option>
          </select>
        </label>
        <label>
          Campaign goal
          <select name="goal">
            <option value="">Recommend based on stage</option>
            {[
              "Test demand",
              "Find early users",
              "Launch a product",
              "Announce a feature",
              "Drive adoption",
            ].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        {typeof window !== "undefined" && (window as any).offlineScan && (
          <label>
            Website access{" "}
            <span>
              <input type="checkbox" name="reader" defaultChecked /> Use Jina
              Reader for public URLs. Only the URL is shared. Pitho and 10X.ing
              use saved pages.
            </span>
          </label>
        )}
        <label>
          Project name
          <input name="name" placeholder="Optional" />
        </label>
        <label>
          Website
          <input name="site" placeholder="example.com" />
        </label>
        <label>
          Public GitHub repo
          <input name="repo" placeholder="owner/repo" />
        </label>
        <label>
          Idea, website text or release notes
          <textarea name="copy" />
        </label>
        <label>
          Saved website
          <input name="page" type="file" accept=".html,.htm" />
        </label>
        <label>
          Logo · optional
          <input type="file" name="logo" accept="image/*" />
        </label>
        <label>
          Product views · up to three
          <input type="file" name="screens" accept="image/*" multiple />
        </label>
      </div>
      <div className="bar">
        <button className="hot" disabled={message === "Reading sources…"}>
          Review findings →
        </button>
        <p role="status">{message}</p>
      </div>
    </form>
  );
}
const pathLabels = [
  "Start",
  "Import",
  "Findings",
  "Keep",
  "Directions",
  "Assets",
];
type Stage = "solo" | "company";
type Pins = Record<string, boolean>;
const locks = {
  brand: "Name",
  hook: "Headline",
  accent: "Accent",
  ground: "Background",
  typeface: "Typography",
  logo: "Logo",
  screens: "Product views",
  next: "Call to action",
};
const garden: Project = {
  ...sample,
  brand: "",
  kind: "idea",
  feature:
    "A plant care app that reminds apartment gardeners when to water each plant.",
  audience: "Apartment gardeners",
  problem: "Which plants need water today?",
  hook: "A little less guesswork at the windowsill.",
  result: "Keep track of watering days.",
  next: "Join the early list",
  url: "",
  notes: "Idea only · no brand supplied",
  evidence: "",
  stage: "solo",
  goal: "Test demand",
};
function download(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const png = (c: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(Error("Image unavailable")))),
  );
async function loadPicture(src?: string) {
  if (!src) return;
  const im = new Image();
  im.crossOrigin = "anonymous";
  im.src = src;
  try {
    await im.decode();
    return im;
  } catch {
    return;
  }
}
function Poster({
  p,
  f,
  i,
  preview = false,
}: {
  p: Project;
  f: number;
  i: number;
  preview?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [error, warn] = useState("");
  useEffect(() => {
    let stale = false;
    const canvas = ref.current!;
    delete canvas.dataset.ready;
    Promise.all([
      media(p),
      loadPicture(p.artUrl),
      document.fonts.load("400 32px Onest"),
    ])
      .then(([m, im]) => {
        if (stale) return;
        render(canvas, p, m, i, f, -1, im);
        canvas.dataset.ready = "true";
        warn(
          p.artUrl && !im
            ? "Artwork unavailable. Showing a generated fallback."
            : (p.logo && !m.logo) || m.shots.length !== p.screens.length
              ? "Check the uploaded images."
              : "",
        );
      })
      .catch(() => warn("Check the uploaded media."));
    return () => {
      stale = true;
    };
  }, [p, f, i]);
  const text = caption(p, i, f);
  return (
    <article>
      <canvas
        ref={ref}
        aria-label={p.headlines?.[i]}
        data-file={formats[f] + "-" + (i + 1)}
      />
      {error && <p>{error}</p>}
      {!preview && (
        <>
          <div className="bar">
            <button
              onClick={async () =>
                download(
                  await png(ref.current!),
                  formats[f] + "-" + (i + 1) + ".png",
                )
              }
            >
              Save PNG ↓
            </button>
            <details>
              <summary>Caption</summary>
              <textarea
                value={text}
                readOnly
                onFocus={(e) => e.target.select()}
              />
            </details>
          </div>
        </>
      )}
    </article>
  );
}
function Pack({
  item,
  update,
}: {
  item: Project;
  update: (value: Project) => void;
}) {
  const gallery = useRef<HTMLDivElement>(null);
  const [message, set] = useState("");
  const p = item;
  const [vision, enable] = useState(false),
    [critique, report] = useState("");
  useEffect(() => {
    if (!(window as any).offlineScan)
      fetch("/api/vision")
        .then((r) => r.json())
        .then((v) => enable(v.available))
        .catch(() => {});
  }, []);
  async function inspect() {
    const graphic =
      gallery.current?.querySelector<HTMLCanvasElement>("canvas[data-ready]");
    if (!graphic) return;
    report("Reviewing…");
    try {
      const { brand, feature, result, audience, problem } = p;
      const response = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brand,
          feature,
          result,
          audience,
          problem,
          notes: p.feedback?.slice(0, 6000) || "",
          image: graphic.toDataURL("image/jpeg", 0.76),
        }),
      });
      const v = await response.json();
      report(
        response.ok
          ? v.score +
              "/100 · " +
              v.critique +
              " " +
              v.suggestion +
              " Suggested line — " +
              v.headline
          : v.error,
      );
    } catch {
      report("Review unavailable.");
    }
  }
  async function bundle() {
    set("Preparing…");
    try {
      const entries: Record<string, Uint8Array> = {};
      const posters =
        gallery.current!.querySelectorAll<HTMLCanvasElement>(
          "canvas[data-ready]",
        );
      if (posters.length !== 12) {
        set("Wait for all 12 graphics to render.");
        return;
      }
      for (const c of posters)
        entries[c.dataset.file + ".png"] = new Uint8Array(
          await (await png(c)).arrayBuffer(),
        );
      if (p.board && Object.keys(p.board).length)
        entries["inspiration.txt"] = strToU8(
          Object.entries(p.board)
            .map(([url, note]) => url + "\n" + note)
            .join("\n\n"),
        );
      entries["captions.txt"] = strToU8(
        formats
          .flatMap((s, f) =>
            [0, 1, 2].map((i) => s + " " + (i + 1) + "\n" + caption(p, i, f)),
          )
          .join("\n\n"),
      );
      entries["direction.txt"] = strToU8(
        [
          p.brand,
          p.direction,
          p.rationale,
          p.credit,
          p.story?.join(" → "),
          p.method,
          ...(p.sources || []),
          p.ground,
          p.accent,
          p.typeface,
        ].join("\n"),
      );
      download(
        new Blob([new Uint8Array(zipSync(entries, { level: 0 }))], {
          type: "application/zip",
        }),
        "Launch-assets.zip",
      );
      set("");
    } catch {
      set("Could not export. Try saving a single image.");
    }
  }
  return (
    <>
      <div className="bar">
        <h1>{p.brand} launch assets</h1>
        <button
          className="hot"
          disabled={message === "Preparing…"}
          onClick={bundle}
        >
          Save 12 graphics + captions ↓
        </button>
        {message}
      </div>
      <p>
        {p.direction} · {p.goal} ·{" "}
        {p.kind === "idea" ? "Early concept" : "Live product"}
      </p>
      <div className="bar">
        {[...formats, "Launch film", "Launch copy"].map((s, k) => (
          <button
            key={s}
            onClick={() =>
              document.getElementById("channel" + k)?.scrollIntoView()
            }
          >
            {s}
          </button>
        ))}
      </div>
      <details>
        <summary>Fine-tune this campaign</summary>
        <div className="fields">
          {[0, 1, 2].map((i) => (
            <label key={i}>
              Headline {i + 1}
              <textarea
                value={p.headlines?.[i]}
                onChange={(e) => {
                  const headlines = p.headlines!.slice();
                  headlines[i] = e.target.value;
                  update({ ...p, headlines });
                }}
              />
            </label>
          ))}
          {(["brand", "next", "ground", "accent", "metric"] as const).map(
            (k) => (
              <label key={k}>
                {k}
                <input
                  type={["ground", "accent"].includes(k) ? "color" : "text"}
                  value={p[k]}
                  onChange={(e) => update({ ...p, [k]: e.target.value })}
                />
              </label>
            ),
          )}
          <label>
            Typeface
            <select
              value={p.typeface}
              onChange={(e) => update({ ...p, typeface: e.target.value })}
            >
              {[
                ...new Set([
                  p.typeface,
                  "Onest",
                  "Georgia",
                  "monospace",
                  "Arial",
                ]),
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Size
            <input
              type="range"
              min=".65"
              max="1.2"
              step=".05"
              value={p.scale || 1}
              onChange={(e) => update({ ...p, scale: +e.target.value })}
            />
          </label>
        </div>
      </details>
      {vision && (
        <details>
          <summary>Visual critique</summary>
          <button onClick={inspect}>
            Send the brief, feedback and first Instagram graphic to OpenAI
          </button>
          <p>{critique}</p>
        </details>
      )}
      <div ref={gallery}>
        {formats.map((s, f) => (
          <div id={"channel" + f} key={s}>
            <h2>
              {s}{" "}
              <small>
                {["1080 × 1350", "1600 × 900", "1200 × 1200", "1270 × 760"][f]}
              </small>
            </h2>
            <div className="grid3">
              {[0, 1, 2].map((i) => (
                <Poster key={i} p={p} f={f} i={i} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div id="channel4">
        <h2>Launch film</h2>
        <Film p={p} key={p.direction} />
      </div>
      <div id="channel5">
        <h2>Launch copy</h2>
        <LaunchPack p={p} />
      </div>
      {p.credit && <p>{p.credit}</p>}
    </>
  );
}
function inspiration(p: Project) {
  const text = [p.feature, p.brand, p.goal, p.audience].join(" ").toLowerCase();
  return research
    .filter(
      (v) => v.route === p.route && v.keywords.some((k) => text.includes(k)),
    )
    .sort(
      (a, b) =>
        b.keywords.filter((k) => text.includes(k)).length -
        a.keywords.filter((k) => text.includes(k)).length,
    )[0];
}
function options(p: Project, keep: Pins, round: number) {
  const base = {
    ...p,
    brand: keep.brand ? p.brand : "",
    hook: keep.hook ? p.hook : "",
    logo: keep.logo ? p.logo : "",
    screens: keep.screens ? p.screens : [],
    eye: false,
    ground: "#161a22",
    accent: "#ff6036",
    next: keep.next ? p.next : "",
    typeface: undefined,
    notes: "",
  };
  return directions(base, round).map((v) => {
    const choice = {
      ...v,
      stage: p.stage,
      goal: p.goal,
      kind: p.kind,
      logo: base.logo,
      screens: base.screens,
    };
    for (const key of Object.keys(locks))
      if (keep[key]) Object.assign(choice, { [key]: p[key as keyof Project] });
    if (keep.hook) choice.headlines = [p.hook, ...(v.headlines || []).slice(1)];
    choice.artUrl =
      keep.screens && p.screens[0]?.startsWith("data:image/")
        ? p.screens[0]
        : undefined;
    const headline = choice.headlines?.[0] || choice.hook;
    choice.direction = choice.brand + " / " + headline;
    const insight = inspiration(choice);
    choice.rationale = [
      "Open with “" + headline + "” Then show the customer’s next step.",
      "Show how it works. The next frame reads “" + choice.headlines?.[1] + "”",
      "Build the launch around a short message. End with “" +
        choice.headlines?.[2] +
        "”",
    ][choice.route];
    if (!keep.typeface && insight?.name === "Vercel") choice.typeface = "Onest";
    if (
      !keep.typeface &&
      insight?.name === "Emil Kowalski" &&
      choice.stage === "solo"
    )
      choice.typeface = "Georgia";
    choice.mode = round % 3;
    return choice;
  });
}
const labels: Record<string, string> = {
  brand: "Name",
  audience: "Audience",
  feature: "What it does",
  result: "Why it matters",
  problem: "Customer problem",
  goal: "Campaign goal",
  next: "Call to action",
  hook: "Opening line",
  url: "Destination",
  metric: "Verified number with context",
};
export default function Projects() {
  const [step, jump] = useState(0),
    [stage, setStage] = useState<Stage>("solo"),
    [brief, set] = useState<Project>(sample),
    [pins, pin] = useState<Pins>({}),
    [round, reroll] = useState(0),
    [chosen, pick] = useState<Project>(),
    [history, save] = useState<Project[]>([]),
    [votes, vote] = useState<Record<string, number>>({}),
    [feedback, note] = useState(""),
    [status, info] = useState("");
  const [feed, results] = useState<Feed>({ checked: [], list: [] });
  const [loading, busy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  function checkLibraries() {
    if ((window as any).offlineScan && !(window as any).previewStorage) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    busy(true);
    refresh(controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        results(result);
        busy(false);
      }
    });
  }
  useEffect(() => () => pending.current?.abort(), []);
  const [refId, setRef] = useState("auto");
  function go(n: number) {
    jump(n);
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const w = window as any;
    try {
      vote(JSON.parse(localStorage.getItem("launchTaste3") || "{}"));
      if (!w.offlineScan)
        save(JSON.parse(localStorage.getItem("launchSaved3") || "[]"));
    } catch {}
  }, []);
  function rate(route: number, n: number) {
    const v = { ...votes, [route]: (votes[route] || 0) + n };
    vote(v);
    try {
      localStorage.setItem("launchTaste3", JSON.stringify(v));
    } catch {}
  }
  function start(v: Stage) {
    setStage(v);
    go(1);
  }
  function found(p: Project) {
    checkLibraries();
    setStage(p.stage || "company");
    set({
      ...p,
      stage: p.stage || "company",
      goal: p.goal || "Drive adoption",
      typeface: /mono/i.test(p.sourceFont || "")
        ? "monospace"
        : /^(georgia|times|serif)/i.test(p.sourceFont || "")
          ? "Georgia"
          : "Onest",
    });
    pin({
      brand: !!p.brand,
      logo: !!p.logo,
      screens: !!p.screens.length,
      accent: p.stage !== "solo" && !!p.evidenceColors?.length,
      ground: p.stage !== "solo" && !!p.evidenceColors?.length,
    });
    pick(undefined);
    reroll(0);
    setRef(p.reference || "auto");
    note("");
    go(2);
  }
  const p = brief;
  function finish(v: Project) {
    const next = { ...v, feedback };
    pick(next);
    const entries = [next, ...history].slice(0, 10);
    save(entries);
    if (!(window as any).offlineScan)
      try {
        localStorage.setItem("launchSaved3", JSON.stringify(entries));
      } catch {
        info("Browser storage full. New campaigns will stay in this tab.");
      }
    go(5);
  }
  const [style, train] = useState<Record<string, number>>({});
  useEffect(() => {
    try {
      train(JSON.parse(localStorage.getItem("launch-features-v1") || "{}"));
    } catch {}
  }, []);
  function remember(v: Project, key: string, n: number) {
    const value =
      key === "type"
        ? v.typeface
        : key === "palette"
          ? v.ground + v.accent
          : key === "pace"
            ? String(v.route)
            : String(v.route);
    const id = key + "-" + value;
    const next = { ...style, [id]: (style[id] || 0) + n };
    train(next);
    try {
      localStorage.setItem("launch-features-v1", JSON.stringify(next));
    } catch {}
  }
  function score(v: Project) {
    return (
      (votes[v.route] || 0) +
      (style["type-" + v.typeface] || 0) +
      (style["palette-" + v.ground + v.accent] || 0) +
      (style["pace-" + v.route] || 0)
    );
  }
  const recommended = suggest(p);
  const active =
    refId === "auto" ? recommended : sources.find((s) => s.id === refId);
  const study = runResearch(
    { ...p, screens: pins.screens ? p.screens : [] },
    feed,
    round,
  );
  const ideas =
    step === 4
      ? options(p, pins, round)
          .map((v) =>
            directFromResearch(
              active && active.route === v.route
                ? applyReference(v, active, pins)
                : { ...v, reference: undefined, credit: undefined },
              study,
              pins,
              refId !== "none",
            ),
          )
          .sort(
            (a, b) =>
              Number(refId !== "auto" && !!b.reference) -
                Number(refId !== "auto" && !!a.reference) ||
              score(b) - score(a) ||
              study.routes[b.route].fit - study.routes[a.route].fit,
          )
      : [];
  return (
    <main className="studio flow">
      <header>
        <button className="word" onClick={() => go(0)}>
          <Asterisk />
          Launch Studio
        </button>
        <div className="steps">
          {pathLabels.map((s, j) => (
            <button
              key={s}
              disabled={j > step}
              aria-current={j === step ? "step" : undefined}
              onClick={() => go(j)}
            >
              {j + 1} {s}
            </button>
          ))}
        </div>
        {!!step && <button onClick={() => go(0)}>+ New project</button>}
      </header>
      <div className="desk">
        {status && <p>{status}</p>}
        {step !== 0 && (
          <button className="back" onClick={() => go(step - 1)}>
            <ArrowLeft size={15} />
            {pathLabels[step - 1]}
          </button>
        )}
        {step === 0 && (
          <>
            <div className="intro">
              <small>01 / START A CAMPAIGN</small>
              <h1>What are you launching?</h1>
              <p>
                Bring a rough idea or an existing brand. Review the brief,
                choose a direction and create your campaign.
              </p>
            </div>
            <div className="paths">
              {(["solo", "company"] as const).map((s, j) => (
                <button key={s} onClick={() => start(s)}>
                  <span className="symbol">{j ? "✳" : "✺"}</span>
                  <span>
                    {j ? "An established brand" : "A solo project"}
                    <em>
                      {j
                        ? "Start from your product, brand assets and release notes."
                        : "Start with an idea, a prototype or your first live product."}
                    </em>
                  </span>
                  <ArrowUpRight />
                </button>
              ))}
            </div>
            <div className="bar">
              <b>Try a sample</b>
              <button onClick={() => found(garden)}>Plant care idea</button>
              <button
                onClick={() =>
                  found({
                    ...sample,
                    evidenceColors: ["#ffffff", "#0a0a0a", "#a64826"],
                  })
                }
              >
                10X.ing
              </button>
              <button
                onClick={() =>
                  found({
                    ...example,
                    evidenceColors: [example.ground, example.accent],
                  })
                }
              >
                Pitho
              </button>
            </div>
            {!!history.length && (
              <>
                <h2>Recent campaigns</h2>
                <div className="bar">
                  {history.map((v, k) => (
                    <button
                      key={k}
                      onClick={() => {
                        found(v);
                        pick(v);
                        go(5);
                      }}
                    >
                      {v.brand} · {v.direction}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {step === 1 && <Import stage={stage} add={found} />}
        {step === 2 && (
          <>
            <h1>Here’s what we found</h1>
            <p>
              {stage === "solo" ? "Solo project" : "Established brand"} ·{" "}
              {p.kind === "idea" ? "Early idea" : "Live product"} · These are
              editable interpretations. Correct anything that doesn’t fit.
            </p>
            <details>
              <summary>Source evidence</summary>
              <pre>{p.notes || p.evidence || p.feature}</pre>
            </details>
            <div className="fields">
              {Object.entries(labels).map(([k, label]) => (
                <label key={k}>
                  {label}
                  <textarea
                    rows={2}
                    placeholder={
                      k === "brand"
                        ? "Leave blank to explore names"
                        : "Optional"
                    }
                    value={String(p[k as keyof Project] || "")}
                    onChange={(e) => set({ ...p, [k]: e.target.value })}
                  />
                </label>
              ))}
            </div>
            <div className="bar">
              {p.evidenceColors?.length
                ? "Detected palette"
                : "Suggested palette"}
              {[
                ...new Set([...(p.evidenceColors || []), p.ground, p.accent]),
              ].map((c) => (
                <span className="chip" key={c}>
                  <i style={{ background: c }} />
                  {c}
                </span>
              ))}
              {p.sourceFont && <span>{p.sourceFont}</span>}
            </div>
            <div className="bar">
              <button
                className="hot"
                disabled={!p.feature.trim()}
                onClick={() => go(3)}
              >
                I agree with this brief →
              </button>
              <button onClick={() => go(1)}>Change source</button>
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h1>What should stay?</h1>
            <p>
              Keep only what feels essential. Your product, audience and
              campaign goal always guide the work.
            </p>
            <div className="bar">
              <button onClick={() => pin({})}>
                Keep nothing · explore freely
              </button>
              <button
                onClick={() =>
                  pin(
                    Object.fromEntries(
                      Object.keys(locks).map((k) => [
                        k,
                        !!(k === "screens"
                          ? p.screens.length
                          : p[k as keyof Project]),
                      ]),
                    ),
                  )
                }
              >
                Keep all available
              </button>
            </div>
            <Palette
              apply={(ground, accent) => {
                set({ ...p, ground, accent });
                pin({ ...pins, ground: true, accent: true });
              }}
            />
            <div className="locks">
              {Object.entries(locks).map(([k, s]) => {
                const value =
                  k === "screens"
                    ? p.screens.length + " supplied"
                    : k === "logo"
                      ? p.logo
                        ? "Supplied"
                        : ""
                      : String(p[k as keyof Project] || "");
                const available =
                  k === "screens" ? !!p.screens.length : !!value;
                return (
                  <button
                    key={k}
                    disabled={!available}
                    aria-pressed={!!pins[k]}
                    onClick={() => pin({ ...pins, [k]: !pins[k] })}
                  >
                    <span>
                      {s}
                      <em>{available ? value : "Not supplied"}</em>
                    </span>
                    {pins[k] && <Check size={19} />}
                  </button>
                );
              })}
            </div>
            <div className="bar">
              {(["ground", "accent"] as const).map((k) => (
                <label key={k}>
                  {k}{" "}
                  <input
                    type="color"
                    value={p[k]}
                    onChange={(e) => {
                      set({ ...p, [k]: e.target.value });
                      pin({ ...pins, [k]: true });
                    }}
                  />
                </label>
              ))}
            </div>
            <button className="hot" onClick={() => go(4)}>
              Explore directions →
            </button>
          </>
        )}
        {step === 4 && (
          <>
            <div className="bar">
              <h1>Choose a direction</h1>
              <button onClick={() => reroll(round + 1)}>
                Explore another set ↻
              </button>
            </div>
            <p>{p.feature}</p>
            <SearchReport
              data={study}
              feed={feed}
              loading={loading}
              update={checkLibraries}
            />
            <Library
              board={p.board || {}}
              save={(board) => set({ ...p, board })}
              suggested={recommended}
              active={active}
              change={setRef}
            />
            <div className="grid3">
              {ideas.map((v, index) => {
                const ref = v.reference ? undefined : inspiration(v);
                return (
                  <div key={v.route} className="proposal">
                    <small>
                      {index === 0
                        ? refId !== "auto" && v.reference
                          ? "YOUR SELECTION"
                          : "FIRST PICK"
                        : "ALTERNATIVE " + index}
                    </small>
                    <Poster p={v} i={0} f={0} preview />
                    <div className="continuations">
                      <Poster p={v} i={1} f={0} preview />
                      <Poster p={v} i={2} f={0} preview />
                    </div>
                    <h2>{v.direction}</h2>
                    <p>{v.rationale}</p>
                    {index === 0 && (
                      <p className="arc">
                        {refId !== "auto" && v.reference
                          ? "You chose this reference."
                          : ideas.some((other) => score(other) < score(v))
                            ? "Your saved preferences helped put this direction first."
                            : v.route === 1 && pins.screens && p.screens.length
                              ? "Your product screens can demonstrate the claim directly."
                              : v.route === 0 && p.kind === "idea"
                                ? "Start with a recognizable problem while the product is still an idea."
                                : v.route === 2 && p.goal === "Test demand"
                                  ? "A direct invitation gives you a way to test interest."
                                  : "Strongest combined match for the brief and the visual studies."}{" "}
                        {study.routes[v.route].risk}
                      </p>
                    )}
                    <p className="arc">{v.story?.join(" → ")}</p>
                    <details>
                      <summary>Why these references?</summary>
                      {study.routes[v.route].references.map((r) => (
                        <Evidence key={r.url} v={r} />
                      ))}
                      <p>{v.method}</p>
                      {index !== 0 && <p>{study.routes[v.route].risk}</p>}
                    </details>
                    <button className="hot" onClick={() => finish(v)}>
                      Create assets for {v.brand} →
                    </button>
                    <div className="bar">
                      <button onClick={() => rate(v.route, 1)}>
                        More like this
                      </button>
                      <button onClick={() => rate(v.route, -1)}>Less</button>
                      <small>{votes[v.route] || 0}</small>
                    </div>
                    <details>
                      <summary>Teach my preferences</summary>
                      {["type", "palette", "pace"].map((key) => (
                        <div className="bar" key={key}>
                          {key}
                          <button onClick={() => remember(v, key, 1)}>
                            Prefer
                          </button>
                          <button onClick={() => remember(v, key, -1)}>
                            Avoid
                          </button>
                        </div>
                      ))}
                      <p>Ranking weight {score(v)} · stored in this browser</p>
                    </details>
                    {ref && (
                      <details>
                        <summary>Design reference</summary>
                        <a href={ref.source} target="_blank" rel="noreferrer">
                          {ref.name} ↗
                        </a>

                        <p>{ref.lesson}</p>
                        <p>{ref.avoid}</p>
                      </details>
                    )}
                  </div>
                );
              })}
            </div>
            <label>
              What feels right or wrong? Save a note with this campaign.
              <textarea
                value={feedback}
                onChange={(e) => note(e.target.value)}
              />
            </label>
          </>
        )}
        {step === 5 && chosen && (
          <Pack
            item={chosen}
            update={(v) => {
              pick(v);
              const next = history.map((x) => (x === chosen ? v : x));
              save(next);
              if (!(window as any).offlineScan)
                try {
                  localStorage.setItem("launchSaved3", JSON.stringify(next));
                } catch {
                  info("Changes stay in this tab.");
                }
            }}
          />
        )}
      </div>
    </main>
  );
}
