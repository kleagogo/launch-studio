import { Campaign } from "../campaign/Campaign";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Check,
  X,
  Shuffle,
  Search,
  Asterisk,
} from "lucide-react";
import { type Study, directions, layouts, groups } from "../studio/catalog";
import {
  makeSet,
  type Brief,
  type Concept,
  type Votes,
} from "../studio/engine";
export const Route = createFileRoute("/")({ component: Studio });
const initial: Brief = {
  brand: "Pitho",
  headline: "Your entire brand. One link.",
  reference: "",
  direction: -1,
  layout: -1,
  accent: "",
  lock: false,
};
const reasons = ["Overall", "Type", "Layout", "Art direction"];
const storage = "launch-studio.feedback.1";
function Poster({ item }: { item: Concept }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let live = true,
      objectUrl = "";
    item.canvas.toBlob((blob) => {
      if (!live || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      live = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item]);
  return (
    <div className="print">
      {url && (
        <img
          src={url}
          alt={directions[item.d].name + " poster"}
          width={1080}
          height={1350}
        />
      )}
    </div>
  );
}
function download(p: Concept) {
  p.canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = directions[p.d].name + ".png";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  });
}
function palette(s: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  if (Math.max(r, g, b) - Math.min(r, g, b) < 23) return "Neutral";
  return b > r && b > g
    ? "Blue"
    : g > r
      ? "Green"
      : g > 1.3 * b && g > 0.75 * r
        ? "Gold"
        : "Red";
}
function Studio() {
  const [refs, setRefs] = useState<Study[]>([]),
    [brief, set] = useState(initial),
    [items, show] = useState<Concept[]>([]),
    [votes, save] = useState<Votes>({}),
    [tab, go] = useState("Campaigns"),
    [busy, wait] = useState(true),
    [error, fail] = useState(""),
    [page, more] = useState(40);
  const [query, search] = useState(""),
    [group, filter] = useState(""),
    [tone, tint] = useState(""),
    [detail, density] = useState("");
  const round = useRef(0);
  async function run(b: Brief, data: Study[], history: Votes) {
    wait(true);
    fail("");
    try {
      const results = await makeSet(
        { ...b, brand: b.brand.trim(), headline: b.headline.trim() },
        data,
        history,
        round.current++,
      );
      show(results);
    } catch {
      fail("Could not render these references. Please retry.");
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    let active = true;
    fetch("/studies.json")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        let history = {};
        try {
          history = JSON.parse(localStorage.getItem(storage) || "{}") || {};
        } catch {}
        setRefs(data);
        save(history);
        void run(initial, data, history);
      })
      .catch(() => {
        fail("Reference index unavailable. Reload to retry.");
        wait(false);
      });
    return () => {
      active = false;
    };
  }, []);
  function vote(p: Concept, reason: number, value: number) {
    const key = p.key + ":" + reason;
    const updated = { ...votes };
    // One active judgment per output. Different copy and references can earn different votes.
    for (const k of Object.keys(updated))
      if (k.slice(0, k.lastIndexOf(":")) === p.key) delete updated[k];
    if (votes[key] !== value) updated[key] = value;
    save(updated);
    try {
      localStorage.setItem(storage, JSON.stringify(updated));
    } catch {
      fail("Feedback is available only until this tab closes.");
    }
  }
  const match = refs.filter(
    (r) =>
      (!group || r.group === group) &&
      (!tone || r.colors.some((s) => palette(s) === tone)) &&
      (!detail || [r.tone, r.detail].includes(detail)) &&
      [r.artist, r.medium, r.title, r.date, r.group, r.focus, ...r.colors]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const pinned = refs.find((r) => r.id === brief.reference);
  function choose(p: Partial<Brief>) {
    set({ ...brief, ...p });
    go("Studio");
    window.scrollTo(0, 0);
  }
  return (
    <main className="studio">
      <header>
        <strong>
          <Asterisk size={32} strokeWidth={3} />
          Launch Studio
        </strong>
        <nav>
          {["Campaigns", "Studio", "Library"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => go(t)}>
              {t}
            </button>
          ))}
        </nav>
        <a href="/pitho">
          Original Pitho <ArrowUpRight size={15} />
        </a>
      </header>
      {error && <p role="alert">{error}</p>}
      <div hidden={tab !== "Campaigns"}>
        <Campaign
          explore={(p) => {
            const b = {
              ...initial,
              brand: p.brand || "Concept",
              headline: p.hook || p.feature,
              accent: p.accent,
              lock: p.brand.toLowerCase() === "pitho",
            };
            choose(b);
            if (refs.length) void run(b, refs, votes);
          }}
        />
      </div>
      {tab === "Campaigns" ? null : tab === "Studio" ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(brief, refs, votes);
            }}
          >
            <div className="brief">
              <label>
                Brand
                <input
                  required
                  maxLength={28}
                  value={brief.brand}
                  onChange={(e) => set({ ...brief, brand: e.target.value })}
                />
              </label>
              <label>
                Headline
                <input
                  required
                  maxLength={95}
                  value={brief.headline}
                  onChange={(e) => set({ ...brief, headline: e.target.value })}
                />
              </label>
              <button
                className="primary"
                disabled={
                  !refs.length ||
                  busy ||
                  !brief.headline.trim() ||
                  !brief.brand.trim()
                }
              >
                <Shuffle size={17} />
                {busy
                  ? "Rendering…"
                  : brief.layout >= 0 && brief.direction >= 0
                    ? "Render poster"
                    : "Generate six"}
              </button>
            </div>
            <div className="tools">
              <select
                aria-label="Art direction"
                value={brief.direction}
                onChange={(e) => set({ ...brief, direction: +e.target.value })}
              >
                <option value={-1}>All 50 directions</option>
                {directions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                aria-label="Composition"
                value={brief.layout}
                onChange={(e) => set({ ...brief, layout: +e.target.value })}
              >
                <option value={-1}>All 100 layouts</option>
                {layouts.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
              <label className="accent">
                <input
                  type="checkbox"
                  checked={brief.lock}
                  onChange={(e) => set({ ...brief, lock: e.target.checked })}
                />
                Ink &amp; paper
              </label>
              <label className="accent">
                <input
                  aria-label="Accent color"
                  type="color"
                  value={brief.accent || "#fc492e"}
                  onChange={(e) => set({ ...brief, accent: e.target.value })}
                />
                Accent
              </label>
              {brief.accent && (
                <button
                  type="button"
                  onClick={() => set({ ...brief, accent: "" })}
                >
                  Reset color
                </button>
              )}
              <button type="button" onClick={() => go("Library")}>
                {pinned ? "Using " + pinned.title.slice(0, 24) : "+ Reference"}
              </button>
              {pinned && (
                <button
                  type="button"
                  aria-label="Clear reference"
                  onClick={() => set({ ...brief, reference: "" })}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </form>
          <div className="heading">
            <h1>Concepts</h1>
            <span>
              1080 × 1350 PNG · {Object.keys(votes).length} ratings in this
              browser
            </span>
          </div>
          <section className="posters" aria-busy={busy}>
            {items.map((p) => (
              <article key={p.key}>
                <Poster item={p} />
                <div className="line">
                  <strong>{directions[p.d].name}</strong>
                  <button
                    title="Download PNG"
                    aria-label="Download PNG"
                    onClick={() => download(p)}
                  >
                    <ArrowDownToLine size={17} />
                  </button>
                </div>
                <div className="sub">{layouts[p.l].name}</div>
                <Feedback p={p} votes={votes} vote={vote} />
                <details>
                  <summary>Technical review · {p.score}/100</summary>
                  <p>{directions[p.d].idea}.</p>
                  <p>
                    {p.contrast}∶1 headline contrast · {p.size}px type ·{" "}
                    {p.coverage}% artwork coverage
                  </p>
                  <p>
                    {p.notes.join(" ") ||
                      "Headline and image density pass the automated checks."}
                  </p>
                  <a href={p.ref.url} target="_blank" rel="noreferrer">
                    <img
                      width="42"
                      src={"/studies/" + p.ref.id + ".webp"}
                      alt=""
                    />
                    {p.ref.title} ↗
                  </a>
                  <button
                    onClick={() =>
                      choose({
                        layout: p.l,
                        direction: p.d,
                        reference: p.ref.id,
                        accent: p.accent,
                      })
                    }
                  >
                    Reuse this setup ↗
                  </button>
                </details>
              </article>
            ))}
          </section>
        </>
      ) : (
        <>
          <div className="heading">
            <h1>Reference library</h1>
            <span>
              {match.length.toLocaleString("en-US")} works · Cleveland Museum of
              Art · CC0
            </span>
          </div>
          <div className="tools filters">
            <label>
              <Search size={17} />
              <input
                aria-label="Search artworks"
                placeholder="Artist, title, medium, year…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            {[
              [group, filter, groups, "Collections"],
              [
                tone,
                tint,
                ["Blue", "Gold", "Green", "Neutral", "Red"],
                "Colors",
              ],
              [
                detail,
                density,
                ["dark", "light", "quiet", "dense"],
                "Visual qualities",
              ],
            ].map(([value, change, options, name]) => (
              <select
                key={String(name)}
                aria-label={String(name)}
                value={String(value)}
                onChange={(e) => (change as typeof tint)(e.target.value)}
              >
                <option value="">{String(name)}</option>
                {(options as string[]).map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ))}
          </div>
          <p>
            Choose a work for its palette. Image-based directions also crop the
            artwork into the poster.
          </p>
          <section className="works">
            {match.slice(0, page).map((r) => (
              <article key={r.id}>
                <button
                  className="work"
                  onClick={() =>
                    choose({ reference: r.id, accent: "", lock: false })
                  }
                >
                  <img
                    loading="lazy"
                    src={"/studies/" + r.id + ".webp"}
                    alt={r.title}
                  />
                  <span>Use reference ↗</span>
                </button>
                <div className="swatches">
                  {r.colors.map((s, i) => (
                    <i key={i} style={{ background: s }} />
                  ))}
                </div>
                <a href={r.url} target="_blank" rel="noreferrer">
                  {r.title} ↗
                </a>
                <p>
                  {r.artist} · {r.date}
                </p>
                <p>
                  {r.medium} · {r.detail} · {r.tone}
                </p>
              </article>
            ))}
          </section>
          {!match.length && <p>No matches. Try a broader search.</p>}
          {match.length > page && (
            <button className="primary" onClick={() => more(page + 40)}>
              Show more
            </button>
          )}
        </>
      )}
    </main>
  );
}
function Feedback({
  p,
  votes,
  vote,
}: {
  p: Concept;
  votes: Votes;
  vote: (p: Concept, r: number, v: number) => void;
}) {
  const [reason, set] = useState(() =>
    Math.max(
      0,
      reasons.findIndex((_, i) => votes[p.key + ":" + i]),
    ),
  );
  const value = votes[p.key + ":" + reason];
  return (
    <div className="rate">
      <select
        aria-label="Reason for rating"
        value={reason}
        onChange={(e) => set(+e.target.value)}
      >
        {reasons.map((s, i) => (
          <option key={s} value={i}>
            {s}
          </option>
        ))}
      </select>
      <button
        aria-label="Reject"
        aria-pressed={value === -1}
        onClick={() => vote(p, reason, -1)}
      >
        <X size={16} />
      </button>
      <button
        aria-label="Approve"
        aria-pressed={value === 1}
        onClick={() => vote(p, reason, 1)}
      >
        <Check size={17} />
      </button>
    </div>
  );
}
