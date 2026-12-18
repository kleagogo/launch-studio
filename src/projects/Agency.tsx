import { remember, taste, weak, improve, type Vote } from "./feedback";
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
  if (p.generated?.length && !m.plates[0])
    throw Error("Generated artwork could not be decoded.");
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
  const [status, say] = useState(""),
    [busy, wait] = useState(false),
    [cards, set] = useState<Card[]>([]),
    [analysis, describe] = useState(""),
    [sources, cite] = useState<string[]>([]);
  const [history, saveVotes] = useState<Vote[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("studio-votes-v1") || "[]");
    } catch {
      return [];
    }
  });
  const brandId = brief.url || brief.brand;
  function vote(idea: Concept, liked: boolean) {
    const next = remember(history, brandId, idea, liked);
    saveVotes(next);
    try {
      localStorage.setItem("studio-votes-v1", JSON.stringify(next));
    } catch {}
  }
  const completed = useRef(new Map<string, string>());
  const cache = useRef(new Map<string, string>());
  const control = useRef<AbortController | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => void run(), 0);
    return () => {
      clearTimeout(timer);
      control.current?.abort();
    };
  }, []);
  async function run(chosen?: Card) {
    const controller = new AbortController();
    control.current = controller;
    wait(true);
    try {
      say("Reading the product and its audience…");
      const list = (await Promise.all(ideas.map((p) => draw(p, 3)))).flat();
      if (controller.signal.aborted) return;
      const initial = sheet(list);
      const { brand, feature, result, audience, problem } = brief;
      async function call(
        task: string,
        notes: string,
        image = initial,
        pass = 0,
      ) {
        const checkpoint = task !== "illustrate" && task !== "production";
        const id = task + pass;
        if (checkpoint && completed.current.has(id))
          return JSON.parse(completed.current.get(id)!);
        const res = await fetch("/api/vision", {
          method: "POST",
          signal: controller.signal,
          redirect: "error",
          headers: {
            "X-Studio-Action": "directions",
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
            references:
              task === "research"
                ? [...new Set(refs)].slice(pass * 3, pass * 3 + 3)
                : [],
          }),
        });
        const data = await res.json();
        if (!res.ok) throw Error(data.error || "Request failed");
        if (checkpoint) completed.current.set(id, JSON.stringify(data));
        return data;
      }
      async function verdict(cs: HTMLCanvasElement[], pass = 0) {
        const { reviews } = await call(
          "verdict",
          "Score " + cs.length + " panels in row order.",
          sheet(cs),
          pass,
        );
        if (reviews.length !== cs.length) {
          completed.current.delete("verdict" + pass);
          throw Error("Review panel count mismatch.");
        }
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
            { preferences: taste(history, brandId) },
            strategy.positioning,
            strategy.keep,
            research.avoid?.slice(0, 180),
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
            generated: [] as string[],
          };
          const [cover] = await draw(p, 1);
          covers.push(cover);
          samples.push({
            project: p,
            idea,
            preview: cover.toDataURL("image/jpeg", 0.88),
            review: { score: 0, repetitive: false, fix: "Pending review" },
          });
        }
        for (let i = 0; i < samples.length; i++) {
          const card = samples[i];
          say("Creating original artwork " + (i + 1) + " of 3…");
          try {
            const art = await paint(card.project, card.idea, card.idea.scene);
            card.project.generated = [art];
            const [cover] = await draw(card.project, 1);
            covers[i] = cover;
            samples[i] = {
              ...card,
              preview: cover.toDataURL("image/jpeg", 0.88),
            };
            set(samples.slice(0, i + 1));
          } catch (error) {
            if (controller.signal.aborted) return;
            throw error;
          }
        }
        say("Comparing the three rendered concepts…");
        const reviews = await verdict(covers);
        const art = samples.map((v) => v.project.generated![0]);
        const rejected = weak(reviews, art);
        if (rejected.length) {
          say(
            "Checking different references for " +
              rejected.length +
              " weak or repeated concepts…",
          );
          const contact = sheet(covers);
          const critique = rejected.map((i) => ({
            slot: i + 1,
            reason: reviews[i].fix.slice(0, 220),
            avoid: plans[i].scene.slice(0, 120),
          }));
          const other = await call(
            "research",
            JSON.stringify({ critique, positioning: strategy.positioning }),
            contact,
            1,
          );
          const { ideas: alternatives } = await call(
            "direction",
            JSON.stringify({
              revision: critique,
              adopt: other.borrow,
              avoid: other.avoid.slice(0, 190),
              preferences: taste(history, brandId),
            }),
            contact,
            1,
          );
          const trial = samples.slice(),
            renders = covers.slice();
          for (const i of rejected) {
            say(
              "Reworking direction " +
                (i + 1) +
                " with a different visual idea…",
            );
            const idea: Concept = {
              ...alternatives[i],
              layout: samples[i].idea.layout,
            };
            const p = {
              ...samples[i].project,
              ground: idea.ground,
              accent: idea.accent,
              typeface: idea.typeface,
              direction: idea.name,
              rationale: idea.reason,
              method: idea.style,
              headlines: [idea.headline],
              posts: [{ ...idea, caption: "" }],
            };
            p.generated = [
              await paint(
                p,
                idea,
                idea.scene,
                "Replacement for slot " + (i + 1) + ". " + reviews[i].fix,
              ),
            ];
            [renders[i]] = await draw(p, 1);
            trial[i] = {
              ...samples[i],
              idea,
              project: p,
              preview: renders[i].toDataURL("image/jpeg", 0.88),
            };
          }
          say("Comparing the revised artwork with the first set…");
          const scores = await verdict(renders, 1);
          for (const i of rejected) {
            const candidate = trial[i].project.generated![0];
            if (
              !art.includes(candidate) &&
              improve(reviews[i], scores[i], art.indexOf(art[i]) !== i)
            ) {
              samples[i] = trial[i];
              reviews[i] = scores[i];
              art[i] = candidate;
            }
          }
        }
        set(samples.map((v, i) => ({ ...v, review: reviews[i] })));
        const remaining = weak(reviews, art);
        say(
          remaining.length
            ? "After one revision round, direction " +
                remaining.map((i) => i + 1).join(", ") +
                " still needs work."
            : "",
        );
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
    <section>
      <p role="status">{status}</p>
      {!busy && status && !status.startsWith("After one") && (
        <button className="backSite" onClick={() => void run()}>
          Resume from failed step
        </button>
      )}
      <div className="threeCards">
        {cards.map((v, i) => (
          <article key={i}>
            <img src={v.preview} alt={v.idea.headline} />
            <h2>{v.idea.name}</h2>
            <p>{v.idea.reason}</p>
            {!busy && v.review.fix !== "Pending review" && (
              <>
                <details>
                  <summary>Critique · {v.review.score}/100</summary>
                  <p>{v.review.fix}</p>
                </details>
                {[true, false].map((liked) => (
                  <button
                    className="tasteVote"
                    key={String(liked)}
                    aria-pressed={history.some(
                      (h) =>
                        h.brand === brandId &&
                        h.style === v.idea.style &&
                        h.liked === liked,
                    )}
                    onClick={() => vote(v.idea, liked)}
                  >
                    {liked ? "More like this" : "Less like this"}
                  </button>
                ))}
              </>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
