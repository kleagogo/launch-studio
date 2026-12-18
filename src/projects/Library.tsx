import { useState } from "react";
import catalog from "./library.json";
import { sources, type Reference } from "./sources";
const libs = [...new Set(catalog.map((v) => v.library))];
export default function Library({
  board,
  save,
  active,
  change,
  suggested,
}: {
  board: Record<string, string>;
  save: (board: Record<string, string>) => void;
  active?: Reference;
  change: (s: string) => void;
  suggested?: Reference;
}) {
  const [library, choose] = useState(""),
    [query, search] = useState(""),
    [limit, more] = useState(8);
  const pinned = catalog.filter((v) => Object.hasOwn(board, v.url));
  const toggle = (url: string) => {
    const copy = { ...board };
    if (Object.hasOwn(copy, url)) delete copy[url];
    else copy[url] = "";
    save(copy);
  };
  const matches = catalog.filter(
    (v) =>
      (!library || library === v.library) &&
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((word) =>
          (v.library + " " + v.name + " " + v.url).toLowerCase().includes(word),
        ),
  );
  return (
    <div className="sourceDesk">
      <div className="bar">
        <b>Brand inspiration</b>
        <select
          aria-label="Brand inspiration"
          value={active?.id || "none"}
          onChange={(e) => change(e.target.value)}
        >
          <option value="none">Product brief only</option>
          {sources.map((s) => (
            <option value={s.id} key={s.id}>
              {s.name} · {s.technique}
              {suggested === s ? " (suggested)" : ""}
            </option>
          ))}
        </select>
        {active && (
          <>
            <a href={active.url} target="_blank" rel="noreferrer">
              View {active.name} ↗
            </a>
            <button onClick={() => change("none")}>Clear</button>
          </>
        )}
      </div>
      <p>
        {active
          ? "One preview uses this study. Your locked choices stay in place."
          : "Choose a study to reinterpret one direction and compare it with the other two."}
      </p>
      <details>
        <summary>
          Browse {catalog.length} public links across {libs.length} libraries
        </summary>
        <p>
          These are public listings and category pages. The six optional
          treatments above have rendering rules. Other links open at the source
          and may require sign-in.
        </p>
        <div className="fields">
          <input
            aria-label="Search reference links"
            placeholder="Search by name, industry or format"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              more(8);
            }}
          />
          <select
            aria-label="Library"
            value={library}
            onChange={(e) => {
              choose(e.target.value);
              more(8);
            }}
          >
            <option value="">All libraries</option>
            {libs.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </div>
        {matches.slice(0, limit).map((v) => (
          <div className="sourceRow" key={v.url}>
            <a href={v.url} target="_blank" rel="noreferrer">
              {v.name} ↗
            </a>
            <small>{v.library}</small>
            <button
              aria-pressed={Object.hasOwn(board, v.url)}
              onClick={() => toggle(v.url)}
            >
              {Object.hasOwn(board, v.url) ? "Saved ✓" : "Save link"}
            </button>
            {sources
              .filter((s) => s.url === v.url)
              .map((s) => (
                <button key={s.id} onClick={() => change(s.id)}>
                  Apply study
                </button>
              ))}
          </div>
        ))}
        {!matches.length && <p>No links found. Try a broader search.</p>}
        {matches.length > limit && (
          <button onClick={() => more(limit + 12)}>
            Show more · {matches.length - limit} remaining
          </button>
        )}
      </details>
      {!!pinned.length && (
        <details open>
          <summary>Saved for this campaign · {pinned.length}</summary>
          <p>
            These notes go into the asset ZIP for your creative review. They do
            not change the renderer.
          </p>
          {pinned.map((v) => (
            <div key={v.url}>
              <div className="bar">
                <a href={v.url} target="_blank" rel="noreferrer">
                  {v.library} · {v.name} ↗
                </a>
                <button onClick={() => toggle(v.url)}>Remove</button>
              </div>
              <input
                style={{ width: "100%" }}
                aria-label={"Notes for " + v.name}
                value={board[v.url]}
                placeholder="What should we borrow or avoid?"
                onChange={(e) => save({ ...board, [v.url]: e.target.value })}
              />
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
