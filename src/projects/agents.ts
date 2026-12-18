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
export const research = z.object({
  observations: phrase,
  borrow: phrase,
  avoid: phrase,
});
export const concept = z.object({
  name: headline,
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
    "Brand strategist. Infer maturity, audience and positioning from supplied evidence and the rendered studies. Identify assumptions, distinctive assets and risks.",
  research:
    "Visual researcher. Challenge assumptions in the strategy. On revision use the critic feedback and fresh references to identify a different medium and subject for each rejected slot. Inspect actual attached reference imagery after the first sheet. Describe specific composition, hierarchy and visual storytelling worth adapting to this brief. If absent explicitly say so and analyze supplied studies alone.",
  direction:
    "Creative director. Use preference examples as soft guidance. In revision mode keep all three slots in order and reinvent rejected slots using the new research and critique. Do not reuse rejected scenes. Propose 3 dramatically different campaign worlds in row order based on strategy and research. Select a contrasting palette and typography to suit each premise. Choose three different visual media specifically suited to this business. Use unrelated subjects, visual metaphors, camera distances, materials and sharp benefit-led headlines. Never recolor or reinterpret the same illustration. Use split, frame, bleed in order. Style describes a coherent visual system. Scene describes one concrete, striking original image without text. Explain why each fits this audience.",
  production:
    "Art director and copywriter. Plan 12 distinct visuals in order: three Instagram, three X, three LinkedIn, three Product Hunt. First post is the chosen concept. Use a distinct scene, concise headline and platform-native caption for each. Across each trio build tension, demonstrate a real workflow, resolve with a useful next step. Vary layout, subject and camera angle. Captions under 220 characters. Product Hunt will use real screens if available. Use only confirmed capabilities.",
  verdict:
    "Visual critic. Evaluate every panel in the sheet in reading order, exactly one review per panel. Give a 0-100 score for brand fit, clarity, typography, differentiation and factual accuracy. Compare subjects and metaphors even when palettes differ. Mark repetitive true only on the weaker member of any similar pair. Challenge generic positioning and weak storytelling. Give a concrete visual revision for each. Preserve real product evidence.",
};
