import { strategize, territories } from "./strategy";
import { Review } from "./Review";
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
import patterns from "./patterns.json";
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
function Tile({
  p,
  i,
  f,
  choose,
}: {
  p: Project;
  i: number;
  f: number;
  choose?: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [issue, set] = useState("");
  useEffect(() => {
    let stale = false;
    Promise.all([media(p), document.fonts.load("400 50px Onest")]).then(
      ([m]) => {
        if (!stale && ref.current) {
          frame(ref.current, p, m, i, f);
          ref.current.dataset.ready = "true";
          const preview = document.createElement("canvas");
          preview.width = 120;
          preview.height = 96;
          const ctx = preview.getContext("2d")!;
          ctx.drawImage(ref.current, 0, 0, 120, 96);
          const px = ctx.getImageData(0, 0, 120, 96).data;
          let visible = 0;
          for (let k = 0; k < px.length; k += 4)
            if (
              Math.abs(px[k] - px[0]) +
                Math.abs(px[k + 1] - px[1]) +
                Math.abs(px[k + 2] - px[2]) >
              155
            )
              visible++;

          set(
            m.shots.length < p.screens.length || (p.logo && !m.logo)
              ? "Missing image. Check the source."
              : visible < 180
                ? "Low contrast at feed size. Adjust the colors."
                : "",
          );
        }
      },
    );
    return () => {
      stale = true;
    };
  }, [p, i, f]);
  const caption = [
    ...new Set(
      [
        line(p, i),
        ...(f === 0
          ? [p.result, p.feature]
          : f === 1
            ? [p.result]
            : [p.problem, p.feature, p.result]),
        p.next,
        p.url,
      ].filter(Boolean),
    ),
  ].join(f === 1 ? " " : "\n\n");
  return (
    <article>
      <canvas ref={ref} aria-label={line(p, i)} onClick={choose} />
      {choose ? (
        <button onClick={choose}>{routes[p.route]} ↗</button>
      ) : (
        <>
          <p>
            {issue || review(p, i)}{" "}
            {f === 1 && caption.length > 280 ? "Over 280 characters." : ""}
          </p>
          <div className="bar">
            <button
              onClick={() => {
                const a = document.createElement("a");
                a.href = ref.current!.toDataURL();
                a.download =
                  p.brand + "-" + formats[f] + "-" + (i + 1) + ".png";
                a.click();
              }}
            >
              Save PNG
            </button>
            <details>
              <summary>Caption</summary>
              <textarea
                readOnly
                onFocus={(e) => e.target.select()}
                value={caption}
              />
            </details>
          </div>
        </>
      )}
    </article>
  );
}
function read(file: File) {
  return new Promise<string>((ok, no) => {
    const reader = new FileReader();
    reader.onload = () => ok(String(reader.result));
    reader.onerror = no;
    reader.readAsDataURL(file);
  });
}
function Import({ add }: { add: (p: Project) => void }) {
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
      const brand =
        field("name") ||
        data?.repo?.guide.name ||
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
      <h1>Bring in a product</h1>
      <p>
        Start with a public URL, GitHub repo, saved HTML or an idea. Check the
        suggested claims before posting.
      </p>
      <div className="fields">
        <label>
          Brand approach
          <select name="identity">
            <option value="keep">Preserve existing cues when available</option>
            <option value="new">Develop a new identity</option>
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
          Stage
          <select name="kind">
            <option value="product">Existing product</option>
            <option value="idea">Early idea</option>
          </select>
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
      </div>
      <div className="bar">
        <button className="hot" disabled={message === "Reading sources…"}>
          Create project
        </button>
        <p role="status">{message}</p>
      </div>
    </form>
  );
}
export default function Projects({ active }: { active: boolean }) {
  const [all, save] = useState([sample, example]),
    [id, select] = useState(0),
    [f, format] = useState(0),
    [open, show] = useState(false),
    [votes, vote] = useState<Record<string, number>>({});
  useEffect(() => {
    try {
      vote(JSON.parse(localStorage.getItem("ls-layout-v1") || "{}"));
    } catch {}
  }, []);
  const [storage, status] = useState("Projects stay in this tab until reload.");
  const [loaded, ready] = useState(false);
  useEffect(() => {
    if ((window as any).offlineScan) return;
    try {
      const saved = localStorage.getItem("launch-projects-v2");
      if (saved) {
        const v = JSON.parse(saved);
        save(v.all);
        select(v.id);
      }
      ready(true);
    } catch {}
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem("launch-projects-v2", JSON.stringify({ all, id }));
      status("Saved in this browser.");
    } catch {
      status("Browser storage full. Changes stay in this tab.");
    }
  }, [all, id, loaded]);
  const p = all[id];
  const variant = (j: number) =>
    j === p.route ? p.angle : j === p.angle ? p.route : j;
  const [assetIssue, assetError] = useState("");
  async function importAsset(url: string, logo: boolean) {
    try {
      const response = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw Error();
      const b = await response.blob();
      if (!/^image\/(jpeg|png|webp|avif|gif)$/.test(b.type) || b.size > 3500000)
        throw Error();
      const encoded = await read(new File([b], "image", { type: b.type }));
      patch(
        logo
          ? { logo: encoded }
          : { screens: [...p.screens.slice(0, 2), encoded] },
      );
      assetError("");
    } catch {
      assetError(
        "This host blocks image reuse or the file is too large. Choose a local image instead.",
      );
    }
  }

  function patch(values: Partial<Project>) {
    save((old) => old.map((v, k) => (k === id ? { ...v, ...values } : v)));
  }
  const rank = (item: Project) =>
    routes
      .map((_, j) => j)
      .sort(
        (a, b) =>
          (votes[b] || 0) - (votes[a] || 0) ||
          Number(!item.screens.length) * (b - a),
      );
  function rate(n: number) {
    const key = "angle" + p.angle;
    const next = {
      ...votes,
      [key]: (votes[key] || 0) + n,
      [p.route]: (votes[p.route] || 0) + n,
    };
    vote(next);
    try {
      localStorage.setItem("ls-layout-v1", JSON.stringify(next));
    } catch {}
  }
  function add(item: Project) {
    save([...all, { ...item, route: rank(item)[0] }]);
    select(all.length);
    show(false);
    format(0);
  }
  const listing = [
    p.brand,
    p.hook,
    p.feature + " " + p.result,
    p.url,
    "Maker comment",
    "Hi Product Hunt! " +
      p.problem +
      " " +
      p.feature +
      " " +
      p.result +
      " What would you like to see next?",
    "Launch checklist",
    "Check the tagline (60 characters), description (500), thumbnail, gallery, demo link and maker profile. Confirm claims and permissions before publishing.",
  ].join("\n\n");
  return (
    <div className="desk">
      <div className="bar switch">
        <select
          aria-label="Project"
          value={id}
          onChange={(e) => {
            select(+e.target.value);
            show(false);
          }}
        >
          {all.map((v, k) => (
            <option value={k} key={k}>
              {v.brand}
            </option>
          ))}
        </select>
        <button className="hot" onClick={() => show(!open)}>
          {open ? "Cancel" : "+ Import project"}
        </button>
        <p>{storage}</p>
      </div>
      {open ? (
        <Import add={add} />
      ) : (
        <div key={id}>
          <div className="identity">
            <small>
              {p.kind === "idea" ? "EARLY IDEA" : "PRODUCT BRIEF"} · {p.brand}
            </small>
            <h1>{p.feature}</h1>
            <p>{p.audience}</p>
          </div>
          <details>
            <summary>Brand & product brief · {p.brand}</summary>
            <p>
              Check inferred copy and suggested claims. Use only assets you can
              publish.
            </p>
            {p.notes && <pre>{p.notes}</pre>}
            {!!p.images?.length && (
              <details>
                <summary>Images found on the website</summary>
                {p.images.map((url) => (
                  <div key={url} className="bar">
                    <span>{url.slice(-55)}</span>
                    <button onClick={() => importAsset(url, false)}>
                      Use as screen
                    </button>
                    <button onClick={() => importAsset(url, true)}>
                      Use as logo
                    </button>
                  </div>
                ))}
                <p>{assetIssue}</p>
              </details>
            )}
            <div className="fields">
              {(
                [
                  "brand",
                  "audience",
                  "problem",
                  "feature",
                  "result",
                  "hook",
                  "next",
                  "url",
                  "metric",
                  "ground",
                  "accent",
                ] as const
              ).map((key) => (
                <label key={key}>
                  {key === "metric"
                    ? "Verified metric or bars (e.g. Jan=5, Feb=8)"
                    : key}
                  <input
                    type={["ground", "accent"].includes(key) ? "color" : "text"}
                    value={p[key]}
                    onChange={(e) => patch({ [key]: e.target.value })}
                  />
                </label>
              ))}
              {(["logo", "screens"] as const).map((k) => (
                <label key={k}>
                  {k} · {k === "logo" ? "one image" : "up to three images"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple={k === "screens"}
                    onChange={async (e) => {
                      const values = await Promise.all(
                        Array.from(e.target.files || [])
                          .slice(0, 3)
                          .map(read),
                      );
                      if (values.length)
                        patch(
                          k === "logo"
                            ? { logo: values[0] }
                            : { screens: values, eye: false },
                        );
                    }}
                  />
                </label>
              ))}
            </div>
          </details>
          <details open={id > 1}>
            <summary>Explore three brand identities</summary>
            <div className="grid3">
              {territories(p).map((v, k) => (
                <article key={v.name}>
                  <button
                    className="swatch"
                    style={{ background: v.ground, color: v.accent }}
                    onClick={() =>
                      patch({
                        ground: v.ground,
                        accent: v.accent,
                        tone: v.tone,
                        typeface: ["Onest", "Georgia", "monospace"][k],
                        route: k,
                      })
                    }
                  >
                    {p.brand}
                  </button>
                  <b>
                    {v.name} · {v.tone}
                  </b>
                  <p>{v.why}</p>
                </article>
              ))}
            </div>
          </details>
          <div className="bar title">
            <h1>Campaign direction</h1>
            <select
              aria-label="Creative freedom"
              value={p.mode}
              onChange={(e) => patch({ mode: +e.target.value })}
            >
              {modes.map((s, i) => (
                <option value={i} key={s}>
                  {s}
                </option>
              ))}
            </select>
            <button
              onClick={() =>
                patch({
                  route: rank(p)[0],
                  angle: p.problem ? 1 : p.result ? 2 : 0,
                })
              }
            >
              Suggest a direction
            </button>
          </div>
          <p>
            {
              [
                "Original proportions and palette",
                "Subtle crops and layered screens",
                "Closer framing and visual repetition",
                "Extreme crops and expressive type",
              ][p.mode]
            }{" "}
            · Choose a treatment below.
          </p>
          <div className="grid3">
            {routes.map((s, j) => (
              <div key={s} className={p.route === j ? "picked" : ""}>
                <Tile
                  p={{
                    ...p,
                    route: j,
                    angle: variant(j),
                    headlines: j === p.route ? p.headlines : [],
                  }}
                  i={0}
                  f={1}
                  choose={() =>
                    patch({
                      route: j,
                      angle: variant(j),
                      headlines: j === p.route ? p.headlines : [],
                    })
                  }
                />
              </div>
            ))}
          </div>
          <div className="bar">
            <select
              aria-label="Campaign angle"
              value={p.angle}
              onChange={(e) => patch({ angle: +e.target.value })}
            >
              {concepts(p).map((s, k) => (
                <option key={k} value={k}>
                  {k + 1} · {s}
                </option>
              ))}
            </select>
            <button onClick={() => rate(1)}>Prefer</button>
            <button onClick={() => rate(-1)}>Use less</button>
            <p>Preference {votes[p.route] || 0}</p>
          </div>
          <details>
            <summary>Why this treatment?</summary>
            {
              [
                "One detail draws attention. Keep context visible for complex tasks.",
                "Layered screens suggest progression. Avoid this for dense tables.",
                "Separate the headline from the evidence. Keep space around the focal point.",
              ][p.route]
            }{" "}
            Pattern reference · {patterns[technique(p, 0)][0]}
          </details>
          <details>
            <summary>Edit artwork & record feedback</summary>
            <div className="fields">
              {[0, 1, 2].map((j) => (
                <label key={j}>
                  Headline {j + 1}
                  <input
                    placeholder={line(p, j)}
                    value={p.headlines?.[j] || ""}
                    onChange={(e) => {
                      const headlines = [...(p.headlines || [])];
                      headlines[j] = e.target.value;
                      patch({ headlines });
                    }}
                  />
                </label>
              ))}
              <label>
                Typeface
                <select
                  value={p.typeface || "Onest"}
                  onChange={(e) => patch({ typeface: e.target.value })}
                >
                  {["Onest", "Georgia", "monospace", "Arial"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                Headline size
                <input
                  type="range"
                  min=".65"
                  step=".05"
                  max="1.25"
                  value={p.scale || 1}
                  onChange={(e) => patch({ scale: +e.target.value })}
                />
              </label>
              <label>
                Vertical position
                <input
                  type="range"
                  min="-2"
                  max="2"
                  step=".25"
                  value={p.offset || 0}
                  onChange={(e) => patch({ offset: +e.target.value })}
                />
              </label>
              <label>
                What worked or needs changing?
                <textarea
                  value={p.feedback || ""}
                  onChange={(e) => patch({ feedback: e.target.value })}
                />
              </label>
              <label>
                Test notes · select to share in chat
                <textarea
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={[
                    p.brand,
                    p.url,
                    p.feature,
                    routes[p.route],
                    line(p, 0),
                    p.feedback,
                  ].join("\n")}
                />
              </label>
            </div>
            <button
              onClick={() =>
                patch({ offset: 0, scale: 1, headlines: [], typeface: "Onest" })
              }
            >
              Reset artwork edits
            </button>
          </details>
          <Review p={p} apply={patch} votes={votes} />
          <div className="bar title">
            <h1>Launch assets</h1>
            {formats.map((s, j) => (
              <button key={s} aria-pressed={j === f} onClick={() => format(j)}>
                {s}
              </button>
            ))}
          </div>
          <div className="grid3">
            {[0, 1, 2].map((j) => (
              <Tile key={j} p={p} i={j} f={f} />
            ))}
          </div>
          {f === 3 && <pre>{listing}</pre>}
          <details>
            <summary>Changelog draft</summary>
            <pre>{compose(p).Changelog}</pre>
          </details>
          <div className="bar title">
            <h1>Launch film</h1>
            <p>
              30 seconds · sound on · keep this tab visible during recording
            </p>
          </div>
          {active && (
            <Film
              p={p}
              key={JSON.stringify({
                ...p,
                screens: p.screens.map((s) => s.length),
                logo: p.logo.length,
              })}
            />
          )}
        </div>
      )}
    </div>
  );
}
