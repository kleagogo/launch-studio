import { useEffect, useState } from "react";
import { frame, media, concepts, routes, type Project } from "./director";
import type { Study } from "../studio/catalog";
export function Review({
  p,
  apply,
  votes,
}: {
  p: Project;
  apply: (v: Partial<Project>) => void;
  votes: Record<string, number>;
}) {
  const [vision, enable] = useState(false),
    [report, set] = useState(""),
    [choice, select] = useState<Partial<Project>>({}),
    [studies, store] = useState<Study[]>([]);
  useEffect(() => {
    const w = window as any;
    if (w.works) store(w.works);
    else
      fetch("/studies.json")
        .then((r) => r.json())
        .then(store)
        .catch(() => {});
    if (!w.offlineScan)
      fetch("/api/vision")
        .then((r) => r.json())
        .then((v) => enable(v.available))
        .catch(() => {});
  }, []);
  useEffect(() => {
    set("");
    select({});
  }, [p]);
  async function assess(ai = false) {
    set("Checking render…");
    try {
      const m = await media(p),
        canvas = document.createElement("canvas"),
        thumb = document.createElement("canvas");
      thumb.width = 216;
      thumb.height = 270;
      const c = thumb.getContext("2d", { willReadFrequently: true })!;
      if (ai) {
        frame(canvas, p, m, 0, 0);
        const { brand, feature, result, audience, problem, notes } = p;
        const res = await fetch("/api/vision", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            brand,
            feature,
            result,
            audience,
            problem,
            notes: notes.slice(0, 6000),
            image: canvas.toDataURL("image/jpeg", 0.78),
          }),
        });
        const v = await res.json();
        if (!res.ok) throw Error(v.error || "Unavailable");
        set(
          v.score +
            "/100 · " +
            v.critique +
            " " +
            v.suggestion +
            " Suggested headline — " +
            v.headline,
        );
        select({
          hook: v.headline,
          angle: 0,
          headlines: [v.headline, ...(p.headlines || []).slice(1)],
        });
        return;
      }
      const candidates = routes
        .flatMap((name, route) =>
          concepts(p)
            .slice(0, 3)
            .map((text, angle) => {
              frame(canvas, { ...p, route, angle, headlines: [] }, m, 0, 0);
              c.drawImage(canvas, 0, 0, 216, 270);
              const pix = c.getImageData(0, 0, 216, 270).data;
              let top = 0,
                base = 0;
              for (let j = 0; j < pix.length; j += 4) {
                if (
                  Math.abs(pix[j] - pix[0]) +
                    Math.abs(pix[j + 1] - pix[1]) +
                    Math.abs(pix[j + 2] - pix[2]) >
                  180
                ) {
                  if (j < 216 * 125 * 4) top++;
                  else base++;
                }
              }
              const score =
                100 -
                Math.abs(top / 27000 - 0.1) * 85 -
                Math.abs(base / 31320 - 0.28) * 40 -
                Math.max(0, text.length - 52) * 0.5 +
                (votes[route] || 0) * 2 +
                (votes["angle" + angle] || 0);
              return { name, route, angle, text, score };
            }),
        )
        .sort((a, b) => b.score - a.score);
      const best = candidates[0];
      set(
        "Compared 9 Instagram renders for headline length, visual balance, contrast and preferences. Pick — " +
          best.name +
          " · " +
          best.text,
      );
      select({
        route: best.route,
        angle: best.angle,
        headlines: [best.text, ...(p.headlines || []).slice(1)],
      });
    } catch (e) {
      set(e instanceof Error ? e.message : "Review failed");
    }
  }
  const rgb = (s: string) =>
    [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const cost = (a: string, b: string) =>
    rgb(a).reduce((sum, x, i) => sum + Math.abs(x - rgb(b)[i]), 0);
  const match = studies
    .map((s) => ({
      s,
      d:
        Math.min(...s.colors.map((x) => cost(x, p.accent))) +
        Math.min(...s.colors.map((x) => cost(x, p.ground))) +
        (s.detail === "quiet" && p.mode < 2 ? -55 : 0),
    }))
    .sort((a, b) => a.d - b.d)[0]?.s;
  return (
    <details>
      <summary>Review & refine</summary>
      <div className="bar">
        <button onClick={() => assess()}>Compare 9 renders</button>
        {vision && (
          <button onClick={() => assess(true)}>
            Send brief and first graphic to OpenAI for review
          </button>
        )}
        {report && <p role="status">{report}</p>}
        {Object.keys(choice).length > 0 && (
          <button onClick={() => apply(choice)}>Apply recommendation</button>
        )}
      </div>
      {match && (
        <p>
          Palette study · {match.title} by {match.artist} · {match.focus} focus{" "}
          <button
            onClick={() =>
              apply({
                accent: match.colors
                  .slice()
                  .sort((a, b) => cost(b, p.ground) - cost(a, p.ground))[0],
              })
            }
          >
            Try contrasting accent
          </button>
        </p>
      )}
    </details>
  );
}
