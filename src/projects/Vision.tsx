import { useEffect, useState } from "react";
import { formats, type Project } from "./director";
type Reply = {
  sources: string[];
  directions?: { name: string; reason: string; execution: string }[];
  score?: number;
  critique?: string;
  suggestion?: string;
  scores?: Record<string, number>;
};
export function sheet(list: HTMLCanvasElement[]) {
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = (280 * list.length) / 3;
  const g = c.getContext("2d")!;
  g.fillStyle = "#eee";
  g.fillRect(0, 0, c.width, c.height);
  list.forEach((v, i) => {
    const s = Math.min(310 / v.width, 270 / v.height);
    const w = s * v.width,
      h = s * v.height;
    g.drawImage(
      v,
      320 * (i % 3) + (320 - w) / 2,
      280 * Math.floor(i / 3) + (280 - h) / 2,
      w,
      h,
    );
  });
  return c.toDataURL("image/jpeg", 0.84);
}
export function Vision({
  p,
  refs,
  planning = false,
}: {
  p: Project;
  refs: string[];
  planning?: boolean;
}) {
  const [enabled, enable] = useState(false),
    [token, key] = useState(""),
    [index, select] = useState(0),
    [busy, wait] = useState(false),
    [error, report] = useState(""),
    [reply, show] = useState<Reply>();
  useEffect(() => {
    if (!(window as any).offlineScan)
      fetch("/api/vision", { cache: "no-store" })
        .then((r) => r.json())
        .then((v) => enable(v.available))
        .catch(() => {});
  }, []);
  if (!enabled) return null;
  async function run() {
    const list = Array.from(
      document.querySelectorAll<HTMLCanvasElement>(
        planning ? ".proposal canvas" : ".desk .grid3 canvas",
      ),
    );
    if (
      list.length !== (planning ? 9 : 12) ||
      list.some((v) => !v.dataset.ready)
    ) {
      report("Wait for the artwork to finish rendering.");
      return;
    }
    wait(true);
    show(undefined);
    report("");
    try {
      const { brand, feature, result, audience, problem, direction } = p;
      const response = await fetch("/api/vision", {
        method: "POST",
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token.trim(),
        },
        body: JSON.stringify({
          task: planning ? "directions" : "review",
          brand,
          feature,
          result,
          audience,
          problem,
          direction,
          channel: planning ? "Direction studies" : list[index].dataset.file,
          headline: planning ? "" : p.headlines?.[index % 3],
          notes: [p.stage, p.goal, p.feedback].join(" ").slice(0, 2500),
          image: planning
            ? sheet(list)
            : list[index].toDataURL("image/jpeg", 0.78),
          campaign: planning ? undefined : sheet(list),
          references: refs.slice(0, 3),
        }),
      });
      const resultData = await response.json();
      if (!response.ok) throw Error(resultData.error || "Review unavailable.");
      show(resultData);
    } catch (e) {
      report(e instanceof Error ? e.message : "Request failed.");
    } finally {
      wait(false);
    }
  }
  return (
    <details className="searchReport">
      <summary>
        {planning ? "AI art direction" : "AI visual critique"} · optional
      </summary>
      <p>
        One paid OpenAI request sends the brief, feedback,{" "}
        {planning ? "nine previews" : "selected graphic and campaign overview"}{" "}
        and up to three available public reference thumbnails. No image
        generation. Trial limit of 25 requests.
      </p>
      <div className="bar">
        <input
          aria-label="Studio access token"
          placeholder="Studio token (not API key)"
          type="password"
          autoComplete="off"
          value={token}
          onChange={(e) => key(e.target.value)}
        />
        {!planning && (
          <select
            aria-label="Graphic to review"
            disabled={busy}
            value={index}
            onChange={(e) => {
              select(Number(e.target.value));
              show(undefined);
            }}
          >
            {formats.flatMap((f, j) =>
              [0, 1, 2].map((i) => (
                <option key={f + i} value={j * 3 + i}>
                  {f} {i + 1}
                </option>
              )),
            )}
          </select>
        )}
        <button disabled={busy || token.trim().length < 32} onClick={run}>
          {busy
            ? "Reviewing…"
            : planning
              ? "Develop three directions"
              : "Review graphic"}
        </button>
      </div>
      <div aria-live="polite">
        {error}
        {reply && (
          <>
            {reply.directions?.map((d, i) => (
              <div key={i}>
                <h3>
                  {i + 1} · {d.name}
                </h3>
                <p>{d.reason}</p>
                <p>{d.execution}</p>
              </div>
            ))}
            {reply.scores && (
              <>
                <h3>{reply.score}/100</h3>
                <p>{reply.critique}</p>
                <p>{reply.suggestion}</p>
                <small>
                  {Object.entries(reply.scores)
                    .map(([k, v]) => k + " " + v)
                    .join(" · ")}
                </small>
              </>
            )}
            <p>
              {reply.sources.length} reference thumbnails reviewed.{" "}
              {reply.sources.map((v, i) => (
                <a key={v} target="_blank" rel="noreferrer" href={v}>
                  Source {i + 1} ↗{" "}
                </a>
              ))}
            </p>
          </>
        )}
      </div>
    </details>
  );
}
