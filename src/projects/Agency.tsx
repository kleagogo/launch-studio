import { remember, taste, weak, improve, type Vote } from "./feedback";
import { useEffect, useRef, useState } from "react";
import { media, type Project } from "./director";
import { render } from "./art";
import { sheet } from "./Vision";
import { BrandStudy, type Board, type Study } from "./BrandStudy";
import { renderIdentity } from "./identity";
import { shortlist, referencesFor, replacementSet } from "./territories";
import type { Concept, Review, Territory } from "./agents";

type Candidate = {
  board: Board;
  canvases: HTMLCanvasElement[];
  art: string;
  territory: Territory;
};
type Props = {
  brief: Project;
  ideas: Project[];
  refs: string[];
  grant?: string;
};
type Research = {
  studies: Study[];
  territories: Territory[];
  observations: string;
  borrow: string;
  avoid: string;
};
const feedbackKey = "studio-votes-v1";
function history() {
  try {
    const list = JSON.parse(localStorage.getItem(feedbackKey) || "[]");
    return Array.isArray(list)
      ? (list
          .filter((v) => typeof v?.style === "string")
          .slice(0, 40) as Vote[])
      : [];
  } catch {
    return [];
  }
}
async function sketch(ideas: Project[]) {
  const list = await Promise.all(
    ideas.map(async (p) => {
      const materials = await media(p);
      return Array.from({ length: 3 }, (_, i) => {
        const canvas = document.createElement("canvas");
        render(canvas, p, materials, i, 0);
        return canvas;
      });
    }),
  );
  return sheet(list.flat());
}
function contact(set: Candidate[]) {
  return sheet(set.flatMap((v) => v.canvases));
}
function distinct(ideas: Concept[]) {
  return (
    new Set(ideas.map((v) => v.scene.trim().toLowerCase())).size === 3 &&
    new Set(ideas.map((v) => v.proposition.trim().toLowerCase())).size === 3
  );
}
export function Agency({ brief, ideas, refs, grant }: Props) {
  const [status, say] = useState("Reading the product…"),
    [failed, fail] = useState(false),
    [cards, set] = useState<Board[]>([]),
    [votes, save] = useState(history);
  const [summary, describe] = useState("");
  const completed = useRef(new Map<string, string>());
  const control = useRef<AbortController | null>(null);
  const brandId = brief.url || brief.brand;
  function vote(idea: Concept, liked: boolean) {
    const next = remember(votes, brandId, idea, liked);
    save(next);
    try {
      localStorage.setItem(feedbackKey, JSON.stringify(next));
    } catch {}
  }
  useEffect(() => {
    const timer = setTimeout(() => void run(), 0);
    return () => {
      clearTimeout(timer);
      control.current?.abort();
    };
  }, []);
  async function run() {
    const controller = new AbortController();
    control.current = controller;
    fail(false);
    const { brand, feature, result, audience, problem } = brief;
    const site = brief.screens.find((v) => v.startsWith("data:image/jpeg"));
    try {
      const initial = await sketch(ideas);
      async function call(
        task: string,
        notes: unknown,
        image = initial,
        pass = 0,
        references: string[] = [],
        slot = 0,
      ) {
        controller.signal.throwIfAborted();
        const id = [task, pass, slot].join("-");
        const cached = completed.current.get(id);
        if (cached) return JSON.parse(cached);
        const response = await fetch("/api/vision", {
          method: "POST",
          signal: controller.signal,
          redirect: "error",
          headers: {
            "X-Studio-Action": "directions",
            "Content-Type": "application/json",
            ...(grant ? { "X-Studio-Run": grant } : {}),
          },
          body: JSON.stringify({
            task,
            brand,
            feature,
            result,
            audience,
            problem,
            image,
            references,
            campaign: task === "strategy" ? site : undefined,
            notes: typeof notes === "string" ? notes : JSON.stringify(notes),
          }),
        });
        const data = await response.json();
        if (!response.ok)
          throw Error(data.error || "The studio could not complete this step.");
        if (task === "verdict" && data.reviews?.length !== 3)
          throw Error("The critic missed a direction.");
        if (task === "direction" && !distinct(data.ideas))
          throw Error(
            "The director repeated a premise. No images were requested for this pass.",
          );
        if (task === "research") shortlist(data.territories);
        completed.current.set(id, JSON.stringify(data));
        return data;
      }
      say("Identifying the audience, alternatives and business promise…");
      const strategy = await call("strategy", {
        site: brief.url,
        source: brief.notes.slice(0, 5500),
        font: brief.sourceFont,
        colors: brief.evidenceColors,
        hasSiteMedia: !!site,
      });
      const tried: string[] = [];
      async function develop(
        pass: number,
        critique: unknown[],
        image: string,
        previous?: Territory[],
        slots: number[] = [],
      ) {
        say(
          pass
            ? "Looking for new references to address the critique…"
            : "Comparing library imagery and exploring 12 strategies…",
        );
        const urls = referencesFor(
          [
            brand,
            feature,
            strategy.positioning,
            strategy.audience,
            JSON.stringify(critique),
          ].join(" "),
          refs,
          tried,
        );
        tried.push(...urls);
        const research: Research = await call(
          "research",
          { strategy, critique },
          image,
          pass,
          urls,
        );
        const territories = previous
          ? replacementSet(research.territories, previous, slots)
          : shortlist(research.territories);
        const evidence = research.studies.map((v) => v.url);
        if (!pass)
          describe(
            strategy.positioning +
              " · 12 strategies compared · " +
              evidence.length +
              " references inspected",
          );
        say(
          pass
            ? "Rewriting the weak directions…"
            : "Developing three identities from the selected strategies…",
        );
        const direction = await call(
          "direction",
          {
            strategy,
            selected: territories,
            observations: research.observations,
            borrow: research.borrow,
            avoid: research.avoid,
            preferences: taste(votes, brandId),
            revision: critique,
          },
          image,
          pass,
          evidence,
        );
        const plans = direction.ideas as Concept[];
        const layouts = new Set<Concept["layout"]>(["split", "frame", "bleed"]);
        for (const plan of plans) {
          if (!layouts.has(plan.layout)) plan.layout = [...layouts][0];
          layouts.delete(plan.layout);
        }
        return {
          plans,
          territories,
          studies: research.studies,
          seen: direction.sources as string[],
        };
      }
      async function make(
        i: number,
        pack: Awaited<ReturnType<typeof develop>>,
        pass: number,
        fix = "",
      ): Promise<Candidate> {
        const idea = pack.plans[i],
          territory = pack.territories[i];
        const source = pack.studies.find(
          (v) => v.url === pack.seen[idea.reference - 1],
        );
        say(
          pass
            ? "Reworking direction " + (i + 1) + "…"
            : "Making the visual system for " +
                idea.name +
                " (" +
                (i + 1) +
                "/3)…",
        );
        const prompt = {
          brand,
          product: feature?.slice(0, 450),
          strategy: territory,
          artDirection: idea.style,
          palette: [idea.ground, idea.accent],
          principle: source ? idea.lesson : undefined,
          topLeft: idea.scene,
          topRight: idea.scenes[0],
          bottomLeft: idea.scenes[1],
          bottomRight: idea.scenes[2],
          fix,
        };
        const { art } = await call("illustrate", prompt, initial, pass, [], i);
        const rendered = await renderIdentity(idea, brand, art, site);
        const board: Board = {
          idea,
          source,
          images: rendered.applications.map((v) =>
            v.toDataURL("image/jpeg", 0.92),
          ),
          tiles: rendered.tiles,
          site: rendered.site,
          changed: !!pass,
        };
        return { board, art, canvases: rendered.applications, territory };
      }
      async function judge(set: Candidate[], pass: number) {
        say(
          "Checking product fit, legibility and repetition across nine applications…",
        );
        const sources = set.flatMap((v) =>
          v.board.source ? [v.board.source.url] : [],
        );
        const data = await call(
          "verdict",
          {
            strategy,
            rows: set.map((v) => ({
              strategy: v.territory,
              headline: v.board.idea.headline,
              voice: v.board.idea.voice,
            })),
            order: "3 rows, 3 applications per row. Exactly three scores.",
          },
          contact(set),
          pass,
          sources,
        );
        return data.reviews as Review[];
      }
      const first = await develop(0, [], initial),
        samples: Candidate[] = [];
      for (let i = 0; i < 3; i++) {
        samples.push(await make(i, first, 0));
        set(samples.map((v) => v.board));
      }
      const reviews = await judge(samples, 0);
      const art = samples.map((v) => v.art);
      const rejected = weak(reviews, art);
      if (rejected.length) {
        const critique = samples.map((v, i) => ({
          slot: i + 1,
          action: rejected.includes(i) ? "replace" : "protect",
          promise: v.territory.promise,
          medium: v.territory.medium,
          subject: v.territory.subject,
          critique: reviews[i].fix,
        }));
        const alternatives = await develop(
          1,
          critique,
          contact(samples),
          first.territories,
          rejected,
        );
        const trials = samples.slice();
        for (const i of rejected) {
          alternatives.plans[i].layout = samples[i].board.idea.layout;
          trials[i] = await make(i, alternatives, 1, reviews[i].fix);
        }
        const revised = await judge(trials, 1);
        for (const i of rejected) {
          const candidate = trials[i];
          if (
            !art.includes(candidate.art) &&
            distinct(
              samples.map((v, k) =>
                k === i ? candidate.board.idea : v.board.idea,
              ),
            ) &&
            improve(reviews[i], revised[i], art.indexOf(art[i]) !== i)
          ) {
            samples[i] = candidate;
            reviews[i] = revised[i];
            art[i] = candidate.art;
          }
        }
      }
      set(samples.map((v, i) => ({ ...v.board, review: reviews[i] })));
      const remaining = weak(reviews, art);
      say(
        remaining.length
          ? "Still below the review threshold · " +
              remaining.map((i) => samples[i].board.idea.name).join(", ")
          : "",
      );
    } catch (e) {
      if (!controller.signal.aborted) {
        fail(true);
        say(e instanceof Error ? e.message : "Run failed.");
      }
    }
  }
  return (
    <section>
      <p>{summary}</p>
      <p role="status">{status}</p>
      {failed && (
        <button className="backSite" onClick={() => void run()}>
          Resume from failed step
        </button>
      )}
      <div className="threeCards">
        {cards.map((v, i) => (
          <article key={i}>
            <BrandStudy board={v} />
            {v.review &&
              [true, false].map((liked) => (
                <button
                  className="tasteVote"
                  key={String(liked)}
                  aria-pressed={votes.some(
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
          </article>
        ))}
      </div>
    </section>
  );
}
