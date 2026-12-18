import type { Finding, Research, Feed } from "./research";

export function Evidence({ v }: { v: Finding }) {
  const a = v.visual;
  return (
    <div className="sourceProof">
      <a href={v.url} target="_blank" rel="noreferrer">
        {v.name} ↗
      </a>
      <small>
        {v.library}
        {v.fresh ? " · listing checked" : ""}
      </small>
      <p>{v.why}</p>
      {a && (
        <div className="bar">
          <span style={{ background: a.base }} />
          <span style={{ background: a.accent }} />
          {a.detail}% detail · {a.focus} focus
        </div>
      )}
    </div>
  );
}
export function SearchReport({
  data,
  feed,
  loading,
  update,
}: {
  data: Research;
  feed: Feed;
  loading: boolean;
  update: () => void;
}) {
  return (
    <details className="searchReport">
      <summary>
        Library research · {data.pool} links searched · {data.shortlist.length}{" "}
        shortlisted
      </summary>
      <p aria-live="polite">
        {loading
          ? "Checking public gallery listings…"
          : feed.checked.length
            ? "Public listings checked via Jina Reader — " +
              feed.checked.join(", ") +
              ". Other sources use the saved index."
            : "Using the saved index. Live listings are unavailable."}
      </p>
      <p>
        Search terms include {data.terms.join(", ")}. The shortlist balances
        product fit, saved references and variety. Two references from different
        libraries inform each direction.
      </p>
      <p>
        Color chips come from previously measured public thumbnails. Detail is
        the proportion of high-contrast edges in a reduced image. Focus marks
        the busiest third. Text-only results are research leads.
      </p>
      <button disabled={loading} onClick={update}>
        Refresh public listings
      </button>
      <div className="grid3">
        {data.shortlist.map((v) => (
          <Evidence key={v.url} v={v} />
        ))}
      </div>
    </details>
  );
}
