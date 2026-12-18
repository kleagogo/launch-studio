import { useEffect, useRef, useState } from "react";
import { media, type Project } from "./director";
import { render } from "./art";
import { sheet } from "./Vision";
import type { Concept, Post, Review } from "./agents";
type Card = {
  project: Project;
  idea: Concept;
  preview: string;
  review: Review;
};
async function draw(p: Project, count: number) {
  const m = await media(p);
  return Array.from({ length: count }, (_, j) => {
    const c = document.createElement("canvas");
    render(c, p, m, j % 3, Math.floor(j / 3));
    return c;
  });
}
const worlds = [
  "Lead with the user's lived problem",
  "Show how the product changes the workflow",
  "Make the outcome tangible with a surprising metaphor",
];
export function Agency({
  brief,
  ideas,
  refs,
  finish,
  locked,
}: {
  brief: Project;
  ideas: Project[];
  refs: string[];
  finish: (p: Project) => void;
  locked: Record<string, boolean>;
}) {
  const [active, enable] = useState(false),
    [token, key] = useState(""),
    [status, say] = useState(""),
    [busy, wait] = useState(false),
    [cards, set] = useState<Card[]>([]),
    [analysis, describe] = useState(""),
    [sources, cite] = useState<string[]>([]);
  const cache = useRef(new Map<string, string>());
  const control = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!(window as any).offlineScan)
      fetch("/api/vision", { cache: "no-store" })
        .then((r) => r.json())
        .then((v) => enable(v.available))
        .catch(() => {});
    return () => control.current?.abort();
  }, []);
  if (!active) return null;
  async function run(chosen?: Card) {
    const controller = new AbortController();
    control.current = controller;
    wait(true);
    try {
      const list = Array.from(
        document.querySelectorAll<HTMLCanvasElement>(".proposal canvas"),
      );
      if (list.length !== 9 || list.some((c) => !c.dataset.ready))
        throw Error("Wait for all nine previews to load.");
      const initial = sheet(list);
      const { brand, feature, result, audience, problem } = brief;
      async function call(task: string, notes: string, image = initial) {
        const res = await fetch("/api/vision", {
          method: "POST",
          signal: controller.signal,
          redirect: "error",
          headers: {
            Authorization: "Bearer " + token.trim(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            task,
            brand,
            feature,
            result,
            audience,
            problem,
            image,
            notes: notes.slice(0, 2500),
            references: task === "research" ? refs : [],
          }),
        });
        const data = await res.json();
        if (!res.ok) throw Error(data.error || "Request failed");
        return data;
      }
      async function verdict(cs: HTMLCanvasElement[]) {
        const { reviews } = await call(
          "verdict",
          "Score " + cs.length + " panels in row order.",
          sheet(cs),
        );
        if (reviews.length !== cs.length)
          throw Error("Review panel count mismatch.");
        return reviews as Review[];
      }
      async function paint(p: Project, idea: Concept, scene: string, fix = "") {
        const prompt = [
          p.brand,
          p.feature,
          p.ground,
          p.accent,
          idea.style,
          scene,
          fix,
        ].join(" | ");
        const prior = cache.current.get(prompt);
        if (prior) return prior;
        const { art } = await call("illustrate", prompt);
        cache.current.set(prompt, art);
        return art as string;
      }
      if (!chosen) {
        say("Analysing the audience and product promise…");
        const strategy = await call(
          "strategy",
          [
            brief.stage,
            brief.goal,
            brief.url,
            brief.sourceFont,
            brief.ground,
            brief.accent,
            brief.feedback,
            brief.notes,
          ].join(" "),
        );
        say("Comparing the brief with library images…");
        const research = await call("research", JSON.stringify(strategy));
        cite(research.sources);
        describe(
          strategy.positioning + " " + strategy.keep + " " + research.borrow,
        );
        say("Developing three independent creative concepts…");
        const { ideas: plans } = await call(
          "direction",
          JSON.stringify([
            worlds,
            strategy.positioning,
            strategy.keep,
            research.observations,
            research.borrow,
          ]),
        );
        if (
          new Set(plans.map((v: Concept) => v.scene.trim().toLowerCase()))
            .size !== 3
        )
          throw Error(
            "The concepts shared a scene. Stopped before image billing.",
          );
        const samples: Card[] = [],
          covers: HTMLCanvasElement[] = [];
        for (let i = 0; i < 3; i++) {
          say("Creating original artwork " + (i + 1) + " of 3…");
          const idea: Concept = {
            ...plans[i],
            headline:
              locked.hook && brief.hook ? brief.hook : plans[i].headline,
            style: plans[i].style,
            layout: ["split", "frame", "bleed"][i],
          };
          const base = {
            ...ideas[i],
            ground: locked.ground ? brief.ground : idea.ground,
            accent: locked.accent ? brief.accent : idea.accent,
            typeface: locked.typeface ? brief.typeface : idea.typeface,
          };
          const p = {
            ...base,
            direction: idea.name,
            rationale: idea.reason,
            method: idea.style,
            posts: [{ ...idea, caption: "" }],
            headlines: [idea.headline],
            generated: [
              await paint(
                base,
                idea,
                idea.scene,
                "Avoid these other subjects: " +
                  plans
                    .filter((v: Concept) => v !== plans[i])
                    .map((v: Concept) => v.scene)
                    .join(" / "),
              ),
            ],
          };

          const [cover] = await draw(p, 1);
          covers.push(cover);
          samples.push({
            project: p,
            idea,
            preview: cover.toDataURL("image/jpeg", 0.88),
            review: { score: 0, fix: "Pending review" },
          });
        }
        say("Comparing the three rendered concepts…");
        set(samples);
        const reviews = await verdict(covers);
        set(samples.map((v, i) => ({ ...v, review: reviews[i] })));
        say("Choose a concept to produce all 12 posts.");
      } else {
        const { project, idea } = chosen;
        say("Writing channel-specific stories and planning each scene…");
        const posts: Post[] = (
          await call(
            "production",
            JSON.stringify([idea, analysis, chosen.review]),
          )
        ).posts;
        posts[0] = {
          ...posts[0],
          headline: idea.headline,
          layout: idea.layout,
          scene: idea.scene,
        };
        const p = {
          ...project,
          posts,
          generated: [...project.generated!],
          headlines: posts.slice(0, 3).map((v) => v.headline),
          story: posts.slice(0, 3).map((v) => v.scene),
        };
        const end = (await media(p)).shots.length ? 9 : 12;
        for (let j = 1; j < end; j++) {
          say("Producing visual " + (j + 1) + " of " + end + "…");
          p.generated.push(await paint(p, idea, posts[j].scene));
        }
        say("Reviewing all 12 rendered posts…");
        let reviews = await verdict(await draw(p, 12));
        const weak = reviews
          .map((v, j) => ({ ...v, j }))
          .filter((v) => v.j > 0 && v.j < end && v.score < 85)
          .sort((a, b) => a.score - b.score)
          .slice(0, 3);
        if (weak.length) {
          const originals = p.generated.slice();
          for (const v of weak) {
            say("Revising post " + (v.j + 1) + " after critique…");
            p.generated[v.j] = await paint(p, idea, posts[v.j].scene, v.fix);
          }
          const revised = await verdict(await draw(p, 12));
          for (const { j } of weak)
            if (revised[j].score > reviews[j].score) reviews[j] = revised[j];
            else p.generated[j] = originals[j];
        }
        p.audit = [
          analysis,
          ...sources,
          ...reviews.map((r, j) => j + 1 + ". " + r.score + "/100 · " + r.fix),
        ].join("\n");
        finish(p);
      }
    } catch (e) {
      say(
        controller.signal.aborted
          ? "Stopped. Completed calls may be billed."
          : e instanceof Error
            ? e.message
            : "Run failed.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className="agency">
      <h2>AI brand studio</h2>
      <p>
        Three original concepts use 7 paid OpenAI calls. Choosing one starts
        production and review with up to 17 more calls. Your brief, rendered
        previews and selected public references go to OpenAI.
      </p>
      <div className="bar">
        <input
          type="password"
          autoComplete="off"
          placeholder="Studio token from Terminal"
          value={token}
          onChange={(e) => key(e.target.value)}
        />
        {busy ? (
          <button onClick={() => control.current?.abort()}>Stop</button>
        ) : (
          <button
            className="hot"
            disabled={token.trim().length < 32}
            onClick={() => run()}
          >
            Generate three visual directions
          </button>
        )}
      </div>
      <p role="status">{status}</p>
      <p>{analysis}</p>
      {sources.map((s, i) => (
        <a key={s} href={s} target="_blank" rel="noreferrer">
          Reference {i + 1} ↗{" "}
        </a>
      ))}
      <div className="grid3">
        {cards.map((v, i) => (
          <article key={i}>
            <img src={v.preview} alt={v.idea.headline} />
            <h3>{v.idea.name}</h3>
            <p>{v.idea.reason}</p>
            <p>
              {v.review.score}/100 · {v.review.fix}
            </p>
            <button disabled={busy} onClick={() => run(v)}>
              Produce campaign →
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
