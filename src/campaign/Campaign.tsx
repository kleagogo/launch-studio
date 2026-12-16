import { useEffect, useState } from "react";
import { ArrowUpRight, Copy, Download, ArrowRight } from "lucide-react";
import {
  versions,
  sections,
  idea,
  sample,
  empty,
  infer,
  channels,
  compose,
  warnings,
  type Channel,
  type Plan,
  type Sources,
} from "./brief";
import { makeSlides, type Slide, type Media } from "./post";
import evidence from "./pitho.json";
const blank = { logo: "", photo: "" };
const fieldNames = {
  brand: "Brand",
  audience: "Who cares?",
  problem: "Customer problem",
  feature: "What you offer",
  result: "Customer outcome",
  hook: "Headline",
  next: "Call to action",
  url: "Destination",
  evidence: "Source or release link",
};
type Field = keyof typeof fieldNames;
const modes = ["Pitho example", "Existing brand", "New idea"];
function valid(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
export function Campaign({ explore }: { explore: (p: Plan) => void }) {
  const [mode, setMode] = useState(0),
    [plan, setPlan] = useState(versions),
    [data, setData] = useState<Sources | null>(evidence),
    [media, setMedia] = useState<Media>(blank);
  const [site, setSite] = useState(""),
    [repo, setRepo] = useState(""),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [status, message] = useState(""),
    [editing, edit] = useState(false);
  const [channel, select] = useState<Channel>("LinkedIn"),
    [output, setOutput] = useState(compose(versions)),
    [slides, setSlides] = useState<Slide[]>([]),
    [visualError, setError] = useState("");
  const [draft, setDraft] = useState(versions),
    [art, setArt] = useState(blank),
    [ready, show] = useState(true),
    [copied, copy] = useState(false);
  function apply(p: Plan, assets: Media) {
    setDraft(p);
    setArt(assets);
    setOutput(compose(p));
    show(true);
    edit(false);
    copy(false);
    message("");
  }
  function reset(m: number, p: Plan) {
    setMode(m);
    setPlan(p);
    setData(m === 0 ? evidence : null);
    setText("");
    setSite("");
    setRepo("");
    setMedia(blank);
    message("");
    select("LinkedIn");
    if (!m) apply(p, blank);
    else {
      show(false);
      edit(false);
    }
  }
  useEffect(() => {
    let active = true;
    setError("");
    setSlides([]);
    makeSlides(draft, art)
      .then((result) => {
        if (active) setSlides(result);
      })
      .catch(() => {
        if (active)
          setError("Could not render the artwork. Try a different image.");
      });
    return () => {
      active = false;
    };
  }, [draft, art]);
  async function scan() {
    setBusy(true);
    message("");
    let source: Sources | null = null;
    try {
      if (mode === 1 && (site.trim() || repo.trim())) {
        const r = await fetch("/api/brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ site, repo }),
        });
        if (!r.ok) throw Error();
        source = await r.json();
      }
    } catch {
      message(
        "Live import needs the hosted studio. Paste product copy or release notes here instead.",
      );
      if (!text.trim()) {
        setBusy(false);
        return;
      }
    }
    setBusy(false);
    setData(source);
    if (!source?.site && !source?.repo && !text.trim()) return;
    const next = infer(
      text,
      mode === 2 ? "idea" : "product",
      source || undefined,
      source?.site ? site.trim() : "",
    );
    if (
      !text.trim() &&
      (source?.repo?.slug.toLowerCase() === "kleagogo/brandportal" ||
        (!repo.trim() &&
          source?.site?.name === "Pitho" &&
          /^(https:\/\/)?(www\.)?pitho\.io\/?$/i.test(site.trim())))
    ) {
      setPlan({ ...versions, shipped: false });
      message(
        "Matched the saved Pitho profile. Check the version policy against the current release.",
      );
    } else {
      setPlan(next);
      message(
        "Review the suggested wording and audience. These are editable assumptions, not verified claims.",
      );
    }
    edit(true);
    show(false);
  }
  function update(k: Field, v: string) {
    const p = { ...plan, [k]: v };
    if (k === "feature" || k === "brand" || k === "evidence") {
      p.shipped = false;
      p.scene = "original";
    }
    if (k === "problem" && p.scene === "version") p.scene = "original";
    setPlan(p);
  }
  function upload(key: keyof Media, file?: File) {
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 5000000
    ) {
      message("Choose a PNG, JPEG or WebP under 5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () =>
      setMedia((old) => ({ ...old, [key]: String(reader.result) }));
    reader.readAsDataURL(file);
  }
  const flags = warnings(draft, output);
  const guide = data?.repo?.guide;
  const review = [
    ...flags,
    ...slides.flatMap((s, i) =>
      s.notes.map((n) => "Slide " + (i + 1) + " · " + n),
    ),
  ];
  return (
    <div className="campaign">
      <div className="modebar">
        {modes.map((m, i) => (
          <button
            key={m}
            disabled={busy}
            aria-pressed={i === mode}
            onClick={() => {
              if (i !== mode) reset(i, [versions, empty, idea][i]);
            }}
          >
            {m}
          </button>
        ))}
      </div>
      {mode !== 0 && (
        <details className="importer" open={!ready}>
          <summary>
            {mode === 2
              ? "Start with an idea"
              : "Import product and brand details"}
          </summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void scan();
            }}
          >
            {mode === 1 && (
              <div className="fields">
                <label>
                  Website
                  <input
                    placeholder="pitho.io"
                    value={site}
                    onChange={(e) => setSite(e.target.value)}
                  />
                </label>
                <label>
                  Public GitHub repo
                  <input
                    placeholder="kleagogo/brandportal"
                    value={repo}
                    onChange={(e) => setRepo(e.target.value)}
                  />
                </label>
              </div>
            )}
            <label>
              {mode === 2
                ? "What are you building, and for whom?"
                : "Product copy or feature notes"}
              <textarea
                placeholder={
                  mode === 2
                    ? "A tool that helps freelance designers write polite payment reminders."
                    : "Paste a feature announcement or describe what changed."
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={4000}
              />
            </label>
            <p>
              {mode === 1
                ? "Use a public URL, a repository, or your own notes. Only URLs are sent for import."
                : "For more control, use one line each for Brand, Audience, Problem, Feature and Result, followed by a colon and your notes."}
            </p>
            <div className="buttons">
              <button
                disabled={busy || !(site + repo + text).trim()}
                className="primary"
              >
                {busy ? "Reading sources…" : "Prepare brief"}{" "}
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (mode === 2) {
                    setPlan(sample);
                    edit(true);
                    show(false);
                  } else {
                    setSite("https://pitho.io");
                    setRepo("kleagogo/brandportal");
                  }
                }}
              >
                {mode === 2
                  ? "Use a founder example"
                  : "Fill with Pitho sources"}
              </button>
              <button type="button" onClick={() => edit(true)}>
                Write brief manually
              </button>
            </div>
          </form>
        </details>
      )}
      {status && <p role="status">{status}</p>}
      {data?.errors.map((e) => (
        <p key={e} role="alert">
          {e}
        </p>
      ))}
      {mode === 0 && (
        <div className="campaignHead">
          <div>
            <p>Pitho &nbsp; / &nbsp; Agency handoff</p>
            <h1>{draft.hook}</h1>
          </div>
          <div className="buttons">
            <select
              aria-label="Feature"
              value={plan.scene === "section" ? "section" : "version"}
              onChange={(e) =>
                reset(0, e.target.value === "section" ? sections : versions)
              }
            >
              <option value="version">Approved versions</option>
              <option value="section">Direct section links</option>
            </select>
            <button onClick={() => edit(!editing)}>
              {editing ? "Hide brief" : "Edit brief"}
            </button>
          </div>
        </div>
      )}
      {mode !== 0 && ready && (
        <div className="campaignHead">
          <h1>{draft.brand || "Your campaign"}</h1>
          <button onClick={() => edit(!editing)}>
            {editing ? "Hide brief" : "Edit brief"}
          </button>
        </div>
      )}
      {data && (data.site || data.repo) && (
        <details className="evidence" open={mode === 1 && !ready}>
          <summary>
            Source review ·{" "}
            {[data.site?.name, data.repo?.slug].filter(Boolean).join(" / ")}
          </summary>
          {data.site && (
            <p>
              {data.site.description}{" "}
              {data.site.video ? "The page includes video." : ""}
            </p>
          )}
          {data.repo && (
            <>
              <p>{data.repo.summary}</p>
              {guide?.voice && <p>{guide.voice}</p>}
              <div className="colors">
                {(guide?.colors.length
                  ? guide.colors
                  : data.site?.colors || []
                ).map((hex, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      edit(true);
                      setPlan({ ...plan, accent: hex });
                    }}
                  >
                    <i style={{ background: hex }} />
                    {hex}
                  </button>
                ))}
              </div>
              <p>
                Recent commits are leads. Verify the customer impact before
                writing a release.
              </p>
              {data.repo.changes.map((c) => (
                <div key={c.sha} className="change">
                  <a
                    href={
                      "https://github.com/" +
                      data.repo?.slug +
                      "/commit/" +
                      c.sha
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {c.title}
                    <ArrowUpRight size={14} />
                  </a>
                  <button
                    onClick={() => {
                      setPlan(
                        c.sha === "21490123727c978ad375b84f1e879ee0f691ab29"
                          ? sections
                          : {
                              ...plan,
                              feature: c.title,
                              hook: c.title,
                              result: "",
                              problem: "",
                              scene: "original",
                              evidence:
                                "https://github.com/" +
                                data.repo?.slug +
                                "/commit/" +
                                c.sha,
                              shipped: false,
                            },
                      );
                      edit(true);
                    }}
                  >
                    Use in brief
                  </button>
                </div>
              ))}
            </>
          )}
          {data.site && (
            <details>
              <summary>Read page excerpts</summary>
              {data.site.copy.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </details>
          )}
          {plan.brand.toLowerCase() === "pitho" && (
            <p>
              Review retention before publishing. The website says “full
              history.” The reviewed code keeps the last three uploads. The eye
              suggests focus, the dark field suggests scale, and a single green
              accent points to the chosen file.
            </p>
          )}
        </details>
      )}
      {editing && (
        <form
          key={mode}
          className="editor"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ ...plan, hook: plan.hook.trim() || plan.feature }, media);
          }}
        >
          <div className="fields">
            {(Object.keys(fieldNames) as Field[])
              .filter((k) => plan.kind === "product" || k !== "evidence")
              .map((k) => (
                <label key={k}>
                  {fieldNames[k]}
                  {["problem", "feature", "result"].includes(k) ? (
                    <textarea
                      value={plan[k]}
                      required={k === "feature"}
                      maxLength={240}
                      onChange={(e) => update(k, e.target.value)}
                    />
                  ) : (
                    <input
                      value={plan[k]}
                      maxLength={
                        k === "brand"
                          ? 40
                          : k === "evidence" || k === "url"
                            ? 350
                            : 120
                      }
                      onChange={(e) => update(k, e.target.value)}
                    />
                  )}
                </label>
              ))}
            <label>
              Voice
              <select
                value={plan.tone}
                onChange={(e) =>
                  setPlan({ ...plan, tone: e.target.value as Plan["tone"] })
                }
              >
                {["Direct", "Founder", "Conversational"].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label>
              Logo on chosen background
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => upload("logo", e.target.files?.[0])}
              />
            </label>
            <label>
              Campaign image
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => upload("photo", e.target.files?.[0])}
              />
            </label>
          </div>
          <div className="buttons">
            {(["ground", "accent"] as const).map((k) => (
              <label key={k}>
                {k === "ground" ? "Background" : "Accent"}{" "}
                <input
                  type="color"
                  value={plan[k]}
                  onChange={(e) => setPlan({ ...plan, [k]: e.target.value })}
                />
              </label>
            ))}
            {plan.kind === "product" && (
              <label>
                <input
                  type="checkbox"
                  checked={plan.shipped}
                  onChange={(e) =>
                    setPlan({ ...plan, shipped: e.target.checked })
                  }
                />{" "}
                I verified this feature is live
              </label>
            )}
          </div>
          <button disabled={busy || !plan.feature.trim()} className="primary">
            Generate campaign <ArrowRight size={16} />
          </button>
        </form>
      )}
      {ready && !editing && (
        <>
          <div className="campaignGrid">
            {slides.map((slide, i) => (
              <div key={i}>
                <a
                  download={
                    (draft.brand || "Campaign") + "-" + (i + 1) + ".png"
                  }
                  href={slide.url}
                >
                  <img src={slide.url} alt={slide.title} />
                  <span>
                    0{i + 1} &nbsp; {["Problem", "Product", "Outcome"][i]}{" "}
                    <Download size={15} />
                  </span>
                </a>
              </div>
            ))}
          </div>
          {visualError && <p role="alert">{visualError}</p>}
          <div className="outputs">
            <div>
              <div className="channels">
                {channels.map((k) => (
                  <button
                    key={k}
                    aria-pressed={channel === k}
                    onClick={() => {
                      select(k);
                      copy(false);
                    }}
                  >
                    {k}
                  </button>
                ))}
              </div>
              {channel === "Changelog" && !draft.shipped ? (
                <p role="status">
                  {draft.kind === "idea"
                    ? "This is a concept. No release to announce yet."
                    : "On hold. Confirm the feature is live in the brief to create a changelog draft."}
                </p>
              ) : (
                <>
                  <textarea
                    aria-label={channel + " draft"}
                    value={output[channel]}
                    onChange={(e) => {
                      setOutput({ ...output, [channel]: e.target.value });
                      copy(false);
                    }}
                  />
                  <div className="buttons">
                    <button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(output[channel]);
                          copy(true);
                        } catch {
                          message(
                            "Select the draft and copy it manually in this browser.",
                          );
                        }
                      }}
                    >
                      <Copy size={15} />
                      {copied ? "Copied" : "Copy draft"}
                    </button>
                    <span>{Array.from(output[channel]).length} characters</span>
                  </div>
                </>
              )}
            </div>
            <aside>
              <h2>Campaign brief</h2>
              <p>{draft.audience}</p>
              <p>{draft.result}</p>
              {draft.scene === "version" && (
                <p>
                  Slide 2 illustrates the version picker. It is not a product
                  screenshot.
                </p>
              )}
              {draft.scene === "section" && (
                <p>Slide 2 shows the public demo’s Logo section.</p>
              )}
              {valid(draft.evidence) && (
                <a href={draft.evidence} target="_blank" rel="noreferrer">
                  Check source <ArrowUpRight size={15} />
                </a>
              )}
              {review.map((flag, i) => (
                <p key={i} className="warning">
                  {flag}
                </p>
              ))}
              <div className="buttons">
                <a
                  download="campaign.json"
                  href={
                    "data:application/json;charset=utf-8," +
                    encodeURIComponent(
                      JSON.stringify(
                        { brief: draft, posts: output, review, sources: data },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  <Download size={15} />
                  Export drafts
                </a>
                <button onClick={() => explore(draft)}>
                  Try layouts <ArrowRight size={15} />
                </button>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
