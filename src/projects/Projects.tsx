import { Agency } from "./Agency";
import { Vision } from "./Vision";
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
  ready,
  extended,
  add,
  stage,
}: {
  add: (p: Project) => Promise<void>;
  ready: boolean;
  extended: boolean;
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
            brandMedia: true,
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
          set(
            data.errors.join(" ") || "Check the website address and try again.",
          );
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
          ...copy.slice(0, 16),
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
      if (data?.site?.evidence) item.screens.push(data.site.evidence);
      const logo = form.get("logo") as File;
      if (logo.size) item.logo = await read(logo);
      await add(item);
      set("");
    } catch {
      set("Could not read this website. Check the URL and try again.");
    }
  }
  return (
    <form
      className="urlOnly"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const value = String(form.get("site")).trim();
        try {
          const u = new URL(
            /^https?:\/\//i.test(value) ? value : "https://" + value,
          );
          if (!u.hostname.includes(".") || u.username || u.password)
            throw Error();
          form.set("site", u.href);
        } catch {
          set("Enter a public website like pitho.io.");
          return;
        }
        form.set("kind", "product");
        form.set("reader", "on");
        form.set("goal", "Launch a product");
        form.set("page", new File([], ""));
        form.set("logo", new File([], ""));
        void submit(form);
      }}
    >
      <div>
        <input
          name="site"
          aria-label="Website"
          placeholder="Paste your website"
          autoComplete="url"
          inputMode="url"
          required
        />
        <button
          type="submit"
          disabled={!ready || message === "Reading sources…"}
        >
          {extended ? "Start paid run →" : "Show 3 directions →"}
        </button>
      </div>
      <small role="status">{message}</small>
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
      if (p.audit) entries["critique.txt"] = strToU8(p.audit);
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
      <Vision
        key={JSON.stringify([
          p.headlines,
          p.direction,
          p.ground,
          p.scale,
          p.offset,
        ])}
        p={p}
        refs={(p.sources || []).map((v) => v.split(" · ").pop()!)}
      />
      {p.audit && (
        <details>
          <summary>Campaign critique</summary>
          <p style={{ whiteSpace: "pre-wrap" }}>{p.audit}</p>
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
  const [brief, set] = useState<Project>(),
    [paid, enable] = useState(false),
    [extended, extend] = useState(false),
    [grant, assign] = useState<string>(),
    [ready, readyState] = useState(false);
  const feed: Feed = { checked: [], list: [] };
  useEffect(() => {
    if (brief) return;
    if ((window as any).offlineScan) {
      readyState(true);
      return;
    }
    fetch("/api/vision", {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    })
      .then((r) => r.json())
      .then((v) => {
        enable(!!v.available && !!v.local);
        extend(
          !!v.available &&
            !!v.local &&
            typeof v.remaining === "number" &&
            v.remaining < 13,
        );
      })
      .catch(() => {
        enable(false);
        extend(false);
      })
      .finally(() => readyState(true));
  }, [brief]);
  const pins = { brand: true, logo: true, screens: true };
  const study = brief && runResearch(brief, feed, 0);
  const ideas =
    brief && study
      ? options(brief, pins, 0).map((v) =>
          directFromResearch(v, study, pins, true),
        )
      : [];
  return (
    <main className="simpleStudio">
      <div className="simpleWord">
        <Asterisk size={28} />
        Launch Studio
      </div>
      {!brief ? (
        <section>
          <h1>Find your brand direction</h1>
          <Import
            ready={ready}
            stage="company"
            extended={extended}
            add={async (value) => {
              let id: string | undefined;
              if (extended) {
                const res = await fetch("/api/vision", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    "X-Studio-Action": "directions",
                  },
                  body: JSON.stringify({ task: "startPaidRun" }),
                });
                if (!res.ok) throw Error();
                id = (await res.json()).id;
              }
              assign(id);
              set(value);
            }}
          />
          {ready && paid && (
            <small>
              {extended
                ? "Your trial has fewer than 13 requests left. This button authorizes one new run outside that limit. "
                : ""}
              Up to 13 paid OpenAI requests per run, including revisions. Public
              site copy and selected images are shared with OpenAI.
            </small>
          )}
        </section>
      ) : (
        <div className="simpleResults">
          <button
            className="backSite"
            onClick={() => {
              readyState(false);
              set(undefined);
            }}
          >
            ← New website
          </button>
          <h1>{brief.brand}</h1>
          {paid ? (
            <Agency
              brief={brief}
              ideas={ideas}
              grant={grant}
              refs={[
                ...ideas.map((v) => study!.routes[v.route].references[0].url),
                ...study!.shortlist.filter((v) => v.visual).map((v) => v.url),
              ]}
            />
          ) : (
            <>
              <small>Local previews · AI is offline</small>
              <div className="threeCards">
                {ideas.map((v) => (
                  <article key={v.route}>
                    <Poster p={v} i={0} f={0} preview />
                    <h2>{v.direction}</h2>
                    <p>{v.rationale}</p>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </main>
  );
}
