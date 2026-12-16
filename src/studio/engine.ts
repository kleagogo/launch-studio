import { directions, layouts, type Study } from "./catalog.ts";
import { illustrate } from "./art.ts";
export type Brief = {
  brand: string;
  headline: string;
  reference: string;
  direction: number;
  layout: number;
  accent: string;
  lock: boolean;
};
export type Votes = Record<string, number>;
export function affinity(votes: Votes, d: number, l: number) {
  let value = 0;
  for (const [key, v] of Object.entries(votes)) {
    const [a, z] = key.split(":").map(Number),
      reason = Number(key.split(":").at(-1));
    if (!directions[a] || !layouts[z]) continue;
    if (reason === 1) {
      value += v * (directions[a].font === directions[d].font ? 5 : 0);
      continue;
    }
    if (reason === 2) {
      value +=
        v *
        ((layouts[z].frame === layouts[l].frame ? 6 : 0) +
          (layouts[z].mask === layouts[l].mask ? 3 : 0));
      continue;
    }
    if (reason === 3) {
      value +=
        v *
        ((a === d ? 9 : 0) +
          (directions[a].group === directions[d].group ? 3 : 0));
      continue;
    }
    value +=
      v *
      ((a === d ? 6 : 0) +
        (directions[a].font === directions[d].font ? 1 : 0) +
        (directions[a].group === directions[d].group ? 2 : 0) +
        (z === l ? 4 : 0) +
        (layouts[z].frame === layouts[l].frame ? 2 : 0) +
        (layouts[z].mask === layouts[l].mask ? 1 : 0));
  }
  return Math.max(-18, Math.min(18, value));
}
function light(hex: string) {
  return [1, 3, 5].reduce((s, p, i) => {
    const a = parseInt(hex.slice(p, p + 2), 16) / 255;
    return (
      s +
      [0.2126, 0.7152, 0.0722][i] *
        (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}
export function render(
  brief: Brief,
  d: number,
  l: number,
  ref: Study,
  im: HTMLImageElement,
  logo?: HTMLImageElement,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const dir = directions[d],
    layout = layouts[l],
    { font } = dir;
  const { bg, ink } = brief.lock
    ? directions[Number(light(dir.bg) < 0.25)]
    : dir;
  c.fillStyle = bg;
  c.fillRect(0, 0, 1080, 1350);
  const [x, y, w, h] = layout.art.map((v, i) => v * (i % 2 ? 13.5 : 10.8));
  c.save();
  c.translate(x + w / 2, y + h / 2);
  if (layout.mask === 4) {
    c.rotate(-0.085);
    c.scale(0.88, 0.88);
  }
  c.beginPath();
  if (layout.mask === 1) c.arc(0, 0, Math.min(w, h) / 2, 0, Math.PI * 2);
  else if (layout.mask === 2) {
    for (let i = 0; i < 3; i++)
      c.rect(-w / 2 + (i * w) / 3, -h / 2, w / 3 - 10, h);
  } else if (layout.mask === 3)
    c.roundRect(-w / 2, -h / 2, w, h, [w / 2, w / 2, 0, 0]);
  else c.rect(-w / 2, -h / 2, w, h);
  c.clip();
  const side = Math.min(w, h);
  c.scale(side / 1000, side / 1000);
  const accent = brief.accent || dir.accent;
  illustrate(
    c,
    d,
    brief.brand,
    im,
    accent,
    brief.lock ? "#babbb3" : ref.colors[2],
    ink,
    bg,
  );
  c.restore();
  const family =
    font === "serif"
      ? "Georgia,serif"
      : font === "mono"
        ? "monospace"
        : "Arial,sans-serif";
  c.fillStyle = ink;
  c.font = "bold 53px " + family;
  if (logo) c.drawImage(logo, 64, 39, 235, 57);
  else c.fillText(brief.brand, 64, 87, 864);
  c.fillStyle = accent;
  c.fillRect(955, 42, 58, 58);
  c.fillStyle = ink;
  const [tx, ty, tw, th] = layout.text.map((v, i) => v * (i % 2 ? 13.5 : 10.8));
  let size = 248,
    lines: string[] = [];
  for (; size >= 10; size -= 2) {
    c.font = (font === "bold" ? "bold " : "") + size + "px " + family;
    c.letterSpacing = font === "mono" ? "0px" : -size * 0.047 + "px";
    lines = [""];
    for (const word of brief.headline.split(/\s+/)) {
      const i = lines.length - 1,
        trial = (lines[i] + " " + word).trim();
      if (c.measureText(trial).width <= tw) lines[i] = trial;
      else lines.push(word);
    }
    if (
      lines.length * size * 1.03 <= th &&
      lines.every((t) => c.measureText(t).width <= tw)
    )
      break;
  }
  const start = ty + (th - lines.length * size * 1.03) / 2;
  lines.forEach((s, i) =>
    c.fillText(s, tx, start + size * (0.81 + i * 1.03), tw),
  );
  const low = light(ink),
    high = light(bg),
    contrast = (Math.max(low, high) + 0.05) / (Math.min(low, high) + 0.05);
  // Compare pixels to the actual paper. Measure how much of the art panel reads at feed size.
  const pixels = c.getImageData(0, 0, 1080, 1350).data;
  let count = 0,
    total = 0;
  for (let j = Math.floor(y); j < y + h; j += 6)
    for (let i = Math.floor(x); i < x + w; i += 6) {
      const p = 4 * (j * 1080 + i);
      total++;
      if (
        Math.abs(pixels[p] - pixels[0]) +
          Math.abs(pixels[p + 1] - pixels[1]) +
          Math.abs(pixels[p + 2] - pixels[2]) >
        85
      )
        count++;
    }
  const coverage = Math.round((100 * count) / total);
  const notes: string[] = [];
  if (lines.length >= 4 && lines.length >= brief.headline.split(/\s+/).length)
    notes.push("One word per line slows reading. Try a wider frame.");
  if (Math.abs(light(accent) - light(bg)) < 0.055)
    notes.push("The accent blends into the background. Increase its contrast.");
  if (brief.brand.length > 22)
    notes.push("The brand lockup is condensed. Try a shorter name.");
  if (contrast < 4.5) notes.push("Increase headline contrast.");
  if (size < 68) notes.push("Shorten the headline or widen its column.");
  if (coverage < 12) notes.push("Enlarge the focal element.");
  if (coverage > 88) notes.push("Try a looser crop.");
  if (lines.length > 1 && lines.at(-1)!.length < 4)
    notes.push("Rebalance the short last line.");
  const score = Math.max(
    0,
    Math.round(
      100 -
        12 * notes.length -
        Math.abs(48 - coverage) * 0.23 -
        Math.max(0, 102 - size) * 0.16,
    ),
  );
  return {
    canvas,
    ref,
    d,
    l,
    accent,
    score,
    notes,
    size,
    contrast: contrast.toFixed(1),
    coverage,
    key: [
      d,
      l,
      ref.id,
      brief.brand,
      brief.headline,
      brief.accent,
      Number(brief.lock),
    ].join(":"),
  };
}
export type Concept = ReturnType<typeof render>;
export async function makeSet(
  brief: Brief,
  refs: Study[],
  votes: Votes,
  round: number,
) {
  const pinned = refs.find((r) => r.id === brief.reference);
  const preset = [0, 1, 14, 24, 9, 35];
  const fixedD = brief.direction >= 0,
    fixedL = brief.layout >= 0;
  const pairs: { d: number; l: number; rank: number }[] = [];
  for (const { id: d } of directions)
    for (const { id: l } of layouts) {
      if ((fixedD && brief.direction !== d) || (fixedL && brief.layout !== l))
        continue;
      const seed = Math.sin((d + 3) * 129 + (l + 1) * 29 + round * 219) * 10000;
      const rank =
        (pinned && [2, 9, 17, 28, 37, 42, 48].includes(d) ? 5 : 0) +
        affinity(votes, d, l) +
        (seed - Math.floor(seed)) * 8 +
        (!round && preset.includes(d) ? 6 : 0) +
        (pinned && directions[d].group === pinned.group ? 5 : 0) +
        ([0, 5, 60, 65, 10, 15].includes(l) ? 2 : 0);
      pairs.push({ d, l, rank });
    }
  const chosen: typeof pairs = [];
  for (const pair of pairs.sort((a, b) => b.rank - a.rank)) {
    if (
      chosen.some(
        (p) =>
          (!fixedD && p.d === pair.d) ||
          (!fixedL && layouts[p.l].frame === layouts[pair.l].frame),
      )
    )
      continue;
    chosen.push(pair);
    if (chosen.length === 6) break;
  }
  const results = await Promise.all(
    chosen.map(async ({ d, l }, i) => {
      const pool = refs.filter((r) => r.group === directions[d].group);
      const ref = pinned || pool[(round * 13 + i * 11 + d) % pool.length];
      const im = new Image();
      im.src = "/studies/" + ref.id + ".webp";
      await im.decode();
      // A pinned study contributes a swatch even to geometric posters.
      const color = pinned?.colors
        .slice()
        .sort(
          (a, b) =>
            Math.abs(light(b) - light(directions[d].bg)) -
            Math.abs(light(a) - light(directions[d].bg)),
        )[0];
      // Preserve each direction's hue while carrying some pigment from the source.
      const mixed =
        "#" +
        [1, 3, 5]
          .map((i) =>
            Math.round(
              0.88 * parseInt(directions[d].accent.slice(i, i + 2), 16) +
                0.12 * parseInt(ref.colors[1].slice(i, i + 2), 16),
            )
              .toString(16)
              .padStart(2, "0"),
          )
          .join("");
      let logo;
      if (brief.brand.toLowerCase() === "pitho") {
        logo = new Image();
        logo.src =
          "/launch/brand/pitho-logo" +
          (light(directions[d].bg) < 0.25 ? "-reverse" : "") +
          ".svg";
        await logo.decode();
      }
      return render(
        {
          ...brief,
          accent: brief.accent || (brief.lock ? "#94fa24" : color || mixed),
        },
        d,
        l,
        ref,
        im,
        logo,
      );
    }),
  );
  return results.sort(
    (a, b) =>
      b.score + affinity(votes, b.d, b.l) - a.score - affinity(votes, a.d, a.l),
  );
}
