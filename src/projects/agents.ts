import { z } from "zod";
const phrase = z.string().min(1).max(600);
const headline = z.string().min(1).max(68);
export const strategy = z.object({
  positioning: phrase,
  audience: phrase,
  maturity: phrase,
  keep: phrase,
  risks: phrase,
});
const compact = z.string().min(1).max(145);
const territory = z.object({
  motive: z.enum([
    "independence",
    "confidence",
    "trust",
    "speed",
    "belonging",
    "discovery",
    "craft",
    "relief",
    "control",
    "growth",
    "delight",
    "status",
  ]),
  promise: compact,
  subject: compact,
  medium: z.enum([
    "documentary photo",
    "paper collage",
    "technical drawing",
    "sculpture",
    "still life",
    "woodcut",
    "textile",
    "editorial illustration",
    "abstract print",
    "miniature set",
    "watercolor",
    "clay model",
  ]),
  fit: z.number().int().min(0).max(100),
});
export type Territory = z.infer<typeof territory>;
export const research = z.object({
  territories: z.array(territory).length(12),
  observations: phrase,
  borrow: phrase,
  avoid: phrase,
});
export const concept = z.object({
  name: headline,
  proposition: compact,
  voice: compact,
  motion: compact,
  composition: compact,
  scenes: z.array(compact).length(3),
  lines: z.array(headline).length(2),
  reference: z.number().int().min(0).max(6),
  lesson: compact,
  bodyFace: z.enum(["Georgia", "Onest", "monospace", "Arial"]),
  ground: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  accent: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  typeface: z.enum(["Georgia", "Onest", "monospace", "Arial"]),
  reason: phrase,
  headline,
  scene: phrase,
  style: phrase,
  layout: z.enum(["split", "frame", "bleed"]),
});
export const direction = z.object({ ideas: z.array(concept).length(3) });
export const production = z.object({
  posts: z
    .array(
      z.object({
        headline,
        scene: phrase,
        caption: phrase,
        layout: z.enum(["split", "frame", "bleed"]),
      }),
    )
    .length(12),
});
export const verdict = z.object({
  reviews: z
    .array(
      z.object({
        score: z.number().int().min(0).max(100),
        repetitive: z.boolean(),
        fix: phrase,
      }),
    )
    .min(3)
    .max(12),
});
export const agents = { strategy, research, direction, production, verdict };
export type Concept = z.infer<typeof concept>;
export type Post = z.infer<typeof production>["posts"][number];
export type Review = z.infer<typeof verdict>["reviews"][number];
export const jobs = {
  strategy:
    "Brand strategist. Infer maturity, audience and positioning from supplied evidence and the rendered studies. Identify what buyers pay for, their emotional barrier and the alternative they use today. Distinguish observed facts from hypotheses. Identify assumptions, distinctive assets and risks. Never invent competitor facts. The first image is a local study, not evidence. A second image, when included, is public site media.",
  research:
    "Visual researcher. Develop exactly 12 territories with concrete product-specific promises, symbolic subjects and image media. Use at least six distinct motives and six distinct media. Score individual fit from 0 to 100 for product evidence and audience relevance. Include unexpected cross-industry analogies. Challenge assumptions in the strategy. On revision use the critic feedback and fresh references to identify a different medium and subject for each rejected slot. Inspect actual attached reference imagery after the first sheet. Describe specific composition, hierarchy and visual storytelling worth adapting to this brief. If absent explicitly say so and analyze supplied studies alone.",
  direction:
    "Creative director. Develop the three selected strategies in order. Preserve each supplied motive, promise, subject and medium. Each must be recognizable without the logo. Explain which buyer problem it solves, the alternative and what makes the claim credible. Never justify choices by describing colors or font psychology. Use a distinct paired type hierarchy, color palette, voice, composition rule and motion behavior. Write a headline and two different short social lines in that voice. Scene is a concrete, richly art-directed lead image. Scenes contains three different companion shots (detail, context, outcome) for the same identity. Avoid tech clichés, glowing icons, floating interfaces, generic stock imagery and repeated compositions. Vary layout, camera distance and subject. Reference is a 1-based index into the supplied reference images, 0 if none. Lesson names a visible design principle and how to adapt it. Use preferences as soft guidance. In revision mode only revise flagged slots, using new subjects and respecting critiques.",
  production:
    "Art director and copywriter. Plan 12 distinct visuals in order: three Instagram, three X, three LinkedIn, three Product Hunt. First post is the chosen concept. Use a distinct scene, concise headline and platform-native caption for each. Across each trio build tension, demonstrate a real workflow, resolve with a useful next step. Vary layout, subject and camera angle. Captions under 220 characters. Product Hunt will use real screens if available. Use only confirmed capabilities.",
  verdict:
    "Visual critic. Each ROW is one brand direction with three applications. Give exactly one review per ROW. Challenge generic AI stock aesthetics, vague headlines, decorative color swaps, irrelevant imagery, mismatched typography, broken panel crops and designs that could work for an unrelated business. Compare all three rows against the actual supplied reference images and product facts. Give a 0-100 score for brand fit, clarity, typography, differentiation and factual accuracy. Compare subjects and metaphors even when palettes differ. Mark repetitive true only on the weaker member of any similar pair. Challenge generic positioning and weak storytelling. Give a concrete visual revision for each. Preserve real product evidence.",
};
