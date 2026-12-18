import type { Concept } from "./agents";
export async function picture(src: string) {
  const im = new Image();
  im.src = src;
  await im.decode();
  return im;
}
function canvas(w: number, h: number) {
  const node = document.createElement("canvas");
  node.width = w;
  node.height = h;
  return node;
}
export function dark(bg: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(bg.slice(i, i + 2), 16) / 255)
    .map((t) => (t <= 0.04045 ? t / 12.92 : ((t + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.18;
}
export async function renderIdentity(
  idea: Concept,
  brand: string,
  art: string,
  site?: string,
) {
  const source = await picture(art);
  const evidence = site ? await picture(site).catch(() => null) : null;
  const plates = Array.from({ length: 4 }, (_, j) => {
    const tile = canvas(512, 512);
    const w = source.width / 2,
      h = source.height / 2;
    tile
      .getContext("2d")!
      .drawImage(
        source,
        (j % 2) * w + w * 0.025,
        Math.floor(j / 2) * h + h * 0.025,
        w * 0.95,
        h * 0.95,
        0,
        0,
        512,
        512,
      );
    return tile;
  });
  const bg = idea.ground,
    ink = dark(bg) ? "#fff" : "#101010",
    accent = idea.accent,
    contrast = dark(accent) ? "#fff" : "#101010";
  function application(i: number) {
    const node = canvas(960, i === 0 ? 810 : i === 1 ? 960 : 620),
      c = node.getContext("2d")!;
    function block(x: number, y: number, w: number, h: number, color: string) {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    }
    function tile(index: number, x: number, y: number, w: number, h: number) {
      const im = plates[index];
      const size = Math.max(w, h);
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.drawImage(im, x + (w - size) / 2, y + (h - size) / 2, size, size);
      c.restore();
    }
    function copy(
      text: string,
      x: number,
      y: number,
      w: number,
      h: number,
      start: number,
      color = ink,
      face = idea.typeface,
      weight = 600,
    ) {
      let size = start,
        lines: string[] = [];
      c.textBaseline = "top";
      c.fillStyle = color;
      for (; size >= 10; size -= 2) {
        c.font = weight + " " + size + 'px "' + face + '", sans-serif';
        c.letterSpacing = (size > 35 ? -0.043 * size : 0) + "px";
        lines = [""];
        for (const word of text.trim().split(/\s+/)) {
          const k = lines.length - 1,
            trial = (lines[k] + " " + word).trim();
          if (lines[k] && c.measureText(trial).width > w) lines.push(word);
          else lines[k] = trial;
        }
        if (
          lines.length * size * 1.1 <= h &&
          lines.every((l) => c.measureText(l).width <= w)
        )
          break;
      }
      lines.forEach((s, j) => c.fillText(s, x, y + j * size * 1.06, w));
    }
    const mark = (color = ink) =>
      copy(brand, 42, 38, 580, 54, 38, color, idea.bodyFace);
    block(0, 0, 960, node.height, bg);
    if (!i) {
      if (idea.layout === "split") {
        tile(0, 469, 0, 491, 810);
        block(40, 191, 85, 11, accent);
        copy(idea.headline, 38, 242, 400, 485, 98);
        mark();
      } else if (idea.layout === "frame") {
        mark();
        copy(idea.headline, 38, 120, 880, 240, 112);
        tile(0, 40, 385, 533, 385);
        tile(1, 590, 385, 330, 385);
        block(830, 40, 90, 35, accent);
      } else {
        tile(0, 0, 0, 960, 810);
        block(0, 0, 960, 104, bg);
        mark();
        block(36, 440, 650, 334, accent);
        copy(idea.headline, 62, 467, 594, 284, 92, contrast);
      }
    } else if (i === 1) {
      block(0, 0, 960, 960, accent);
      if (idea.layout === "frame") {
        tile(2, 0, 0, 960, 960);
        block(0, 0, 425, 960, bg);
        mark();
        copy(idea.lines[0], 42, 215, 340, 675, 96);
      } else if (idea.layout === "bleed") {
        tile(2, 55, 50, 850, 590);
        copy(idea.lines[0], 48, 672, 858, 248, 102, contrast);
      } else {
        mark(contrast);
        copy(idea.lines[0], 40, 142, 880, 395, 147, contrast);
        tile(1, 0, 550, 480, 410);
        tile(2, 480, 550, 480, 410);
      }
    } else {
      if (evidence) {
        const z = Math.min(490 / evidence.width, 536 / evidence.height);
        c.drawImage(
          evidence,
          700 - (evidence.width * z) / 2,
          310 - (evidence.height * z) / 2,
          evidence.width * z,
          evidence.height * z,
        );
        mark();
        copy(idea.lines[1], 40, 156, 380, 420, 75);
      } else if (idea.layout === "split") {
        tile(3, 0, 0, 480, 620);
        copy(brand, 525, 50, 390, 48, 31, ink, idea.bodyFace);
        copy(idea.lines[1], 523, 165, 402, 396, 80);
      } else {
        mark();
        tile(3, 530, 88, 395, 480);
        block(40, 540, 435, 28, accent);
        copy(idea.lines[1], 38, 142, 445, 354, 87);
      }
    }
    return node;
  }
  return {
    applications: [0, 1, 2].map(application),
    tiles: plates.map((p) => p.toDataURL("image/jpeg", 0.88)),
    site: !!evidence,
  };
}
