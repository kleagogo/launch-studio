import { Vector3 } from "three";
import { gsap } from "gsap";
import type { Plan } from "../campaign/brief";
import patterns from "./patterns.json";
export type Project = Plan & {
  screens: string[];
  logo: string;
  metric: string;
  eye: boolean;
  mode: number;
  route: number;
  angle: number;
  notes: string;
};
export const modes = ["Faithful", "Elevated", "Exploratory", "Experimental"];
export const routes = ["Close study", "Sequence", "Field notes"];
export const formats = ["Instagram", "X", "LinkedIn", "Product Hunt"];
export function concepts(p: Project) {
  const { problem, hook, feature, result, brand, audience, next } = p;
  return [
    hook,
    problem,
    result,
    feature,
    audience && "For " + audience,
    p.metric || brand + " in detail",
    p.eye ? "Which final is final?" : "Inside " + brand,
    p.eye ? "One logo. Three “finals.”" : "Why we built " + brand,
    p.eye ? "Still sending attachments?" : "Meet " + brand,
    next + " " + brand,
  ].map((s, i) => s || (i === 2 ? next : brand));
}
export function line(p: Project, i: number) {
  const a = concepts(p);
  if (!i) return a[p.angle];
  const list = p.eye
    ? [
        "Which version?",
        "One link to the current logo.",
        "The file changes. The link stays.",
        "Send the hub. Skip the ZIP.",
      ]
    : [
        p.feature,
        p.result,
        p.problem,
        p.next + " " + p.brand,
        "Inside " + p.brand,
      ];
  return (
    [...new Set(list.filter((v) => v && v !== a[p.angle]))][i - 1] || p.brand
  );
}
export function technique(p: Project, i: number): keyof typeof patterns {
  return p.metric && i === 2
    ? "number-ticker"
    : p.route === 1
      ? "stacked-cards"
      : p.route === 2
        ? "comparison"
        : p.screens.length
          ? "screenshot"
          : "text-reveal";
}
export function review(p: Project, i: number) {
  const title = line(p, i);
  return (
    [
      title.length > 65 ? "Clarity · shorten the headline" : "",
      !p.result ? "Value · add the outcome" : "",
      !p.logo && !p.screens.length ? "Brand · add a logo or product view" : "",
      title === p.brand || title.startsWith("Meet ")
        ? "Originality · lead with a specific detail"
        : "",
      p.mode > 1 && p.screens.length
        ? "Check the crop against the original"
        : "",
    ]
      .filter(Boolean)
      .join(" / ") || "Clear headline · outcome and brand assets present"
  );
}
export const asset = (key: string) =>
  (window as any).art?.["project/" + key] || "/project/" + key;
export async function media(p: Project) {
  const load = async (src: string) => {
    if (!src) return null;
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.src = src.startsWith("/project/") ? asset(src.slice(9)) : src;
    try {
      await im.decode();
      return im;
    } catch {
      return null;
    }
  };
  const [logo, ...shots] = await Promise.all([p.logo, ...p.screens].map(load));
  return { logo, shots: shots.filter((s): s is HTMLImageElement => !!s) };
}
type Media = Awaited<ReturnType<typeof media>>;
export function frame(
  canvas: HTMLCanvasElement,
  p: Project,
  m: Media,
  i: number,
  f: number,
  time = -1,
  eye?: HTMLVideoElement,
) {
  const c = canvas.getContext("2d")!,
    w = [1080, 1600, 1200, 1270][f],
    h = [1350, 900, 1200, 760][f];
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const film = time >= 0,
    wide = w > h,
    t = time,
    ease = gsap.parseEase("power3.inOut"),
    clamp = (n: number) => Math.min(1, Math.max(0, n));
  const bg = p.ground,
    light = (s: string) =>
      [0.2126, 0.7152, 0.0722].reduce(
        (a, b, j) => a + b * parseInt(s.slice(1 + j * 2, 3 + j * 2), 16),
        0,
      );
  const fg = light(bg) > 145 ? "#101114" : "#fcfbf7",
    ink = Math.abs(light(p.accent) - light(bg)) < 64 ? fg : p.accent;
  const pad = w * 0.054;
  function box(
    x: number,
    y: number,
    b: number,
    d: number,
    color: string,
    r = 0,
  ) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, b, d, r);
    c.fill();
  }
  function type(
    s: string,
    x: number,
    y: number,
    b: number,
    d: number,
    size: number,
    color = fg,
  ) {
    let rows: string[] = [];
    do {
      c.font = "400 " + size + "px Onest, sans-serif";
      c.letterSpacing = -size * 0.042 + "px";
      rows = [""];
      for (const word of s.split(/\s+/)) {
        const last = rows.length - 1,
          add = (rows[last] + " " + word).trim();
        if (rows[last] && c.measureText(add).width > b) rows.push(word);
        else rows[last] = add;
      }
      if (
        rows.length * size <= d &&
        rows.every((r) => c.measureText(r).width <= b)
      )
        break;
      size *= 0.93;
    } while (size > 8);
    c.fillStyle = color;
    c.textBaseline = "top";
    rows.forEach((v, k) => c.fillText(v, x, y + k * size, b));
  }
  function photo(
    im: HTMLImageElement,
    x: number,
    y: number,
    b: number,
    d: number,
    z = 1,
    focus = 0.5,
    fy = 0.5,
  ) {
    const scale = Math.min(b / im.width, d / im.height) * z,
      B = im.width * scale,
      D = im.height * scale;
    const X = x + (b - B) * focus,
      Y = y + (d - D) * fy;
    c.save();
    c.shadowColor = "#0005";
    c.shadowBlur = 36;
    c.shadowOffsetY = 16;
    box(Math.max(x, X), Math.max(y, Y), Math.min(b, B), Math.min(d, D), bg, 14);
    c.restore();
    c.save();
    c.beginPath();
    c.roundRect(x, y, b, d, 14);
    c.clip();
    c.drawImage(im, X, Y, B, D);
    c.restore();
  }
  box(0, 0, w, h, bg);
  function signature() {
    if (m.logo) {
      const scale = Math.min(
        (w * 0.21) / m.logo.width,
        (h * 0.057) / m.logo.height,
      );
      c.drawImage(
        m.logo,
        pad,
        pad * 0.7,
        m.logo.width * scale,
        m.logo.height * scale,
      );
    } else type(p.brand, pad, pad * 0.7, w * 0.6, h * 0.07, w * 0.038);
  }
  if (film && t >= 26) {
    const a = ease(clamp((t - 26) * 1.6));
    c.save();
    c.globalAlpha = a;
    if (m.logo) {
      const b = Math.min(w * 0.38, (h * 0.22 * m.logo.width) / m.logo.height);
      c.drawImage(
        m.logo,
        (w - b) / 2,
        h * 0.33,
        b,
        (b * m.logo.height) / m.logo.width,
      );
    } else type(p.brand, pad, h * 0.34, w * 0.87, h * 0.22, 160);
    c.textAlign = m.logo ? "center" : "left";
    type(
      p.url || p.next,
      m.logo ? w / 2 : pad,
      h * 0.64,
      w * 0.86,
      90,
      52,
      ink,
    );
    c.restore();
    return;
  }
  if (film && p.eye && t < 12) {
    if (t < 3 && eye?.readyState && eye.readyState >= 2) {
      const z =
        Math.max(w / eye.videoWidth, h / eye.videoHeight) * (1 + t * 0.03);
      c.drawImage(
        eye,
        (w - eye.videoWidth * z) / 2,
        (h - eye.videoHeight * z) / 2,
        eye.videoWidth * z,
        eye.videoHeight * z,
      );
      return;
    }
    if (t >= 3 && t < 9) {
      for (let j = 0; j < 52; j++) {
        const z = 1 + ((j * 7.7 + 40 - (t - 3) * 3) % 10),
          v = new Vector3(
            Math.sin(j * 13) * 4,
            Math.cos(j * 11) * 2.8,
            z,
          ).multiplyScalar(1 / z);
        c.save();
        c.translate(w * (0.5 + v.x), h * (0.5 + v.y));
        c.rotate(Math.sin(j) * 0.25);
        c.globalAlpha = (1 - z / 12) * clamp(9 - t);
        type(
          "logo_final" + (j ? "_" + j : "") + ".svg",
          0,
          0,
          1800 / z,
          300 / z,
          175 / z,
          j % 7 ? fg : ink,
        );
        c.restore();
      }
    }
    if (t > 5 && t < 10) {
      box(310, 345, 980, 204, bg, 100);
      type("Which version?", 386, 368, 850, 164, 146);
    }
    if (t > 10) {
      const r = 100 + 570 * (1 - ease(clamp(t - 10)));
      c.strokeStyle = ink;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(800, 450, r, 0, 7);
      c.stroke();
      box(792, 442, 16, 16, ink, 8);
    }
    return;
  }
  const start = film ? (p.eye ? 12 : 0) : 0,
    span = (26 - start) / 3,
    phase = film ? (t - start) / span : 0,
    u = phase % 1;
  if (film) i = Math.min(2, Math.floor(phase));
  const slide = film ? ease(clamp(u * 4)) : 1;
  signature();
  const label = "0" + (i + 1) + "   /   03";
  type(
    label,
    w - pad - w * 0.12,
    pad * 0.8,
    w * 0.13,
    h * 0.05,
    w * 0.018,
    ink,
  );
  const title =
    film && p.eye
      ? ["Find the current logo.", "Copy the brand color.", "Share one link."][
          i
        ]
      : line(p, i);
  const editorial = p.route === 2 && !film;
  const split = wide && !editorial;
  if (editorial) {
    box(pad, h * 0.45, w - 2 * pad, 3, ink);
    type(
      p.metric && i === 2
        ? "DATA"
        : p.screens.length
          ? "PRODUCT VIEW"
          : "STUDIO NOTE",
      pad,
      h * 0.51,
      w * 0.29,
      h * 0.07,
      w * 0.024,
      ink,
    );
    type(p.result || p.feature, pad, h * 0.61, w * 0.29, h * 0.26, w * 0.032);
  }
  const tx = pad,
    ty = split ? h * 0.265 : h * (wide ? 0.16 : 0.123);
  c.save();
  c.translate(0, (1 - slide) * 42);
  c.globalAlpha = slide;
  type(
    title,
    tx,
    ty,
    split ? w * 0.39 : w * 0.89,
    split ? h * 0.48 : h * (wide ? 0.255 : 0.31),
    split ? w * 0.074 : w * 0.097,
    i === 1 ? ink : fg,
  );
  c.restore();
  let x = editorial ? w * 0.41 : split ? w * 0.51 : pad,
    y = editorial ? h * 0.5 : split ? h * 0.17 : h * 0.47,
    b = w - x - pad,
    d = h - y - h * 0.075;
  if (p.route === 1) {
    c.save();
    c.globalAlpha = 0.16;
    box(x, y, b, d, p.accent, 24);
    c.restore();
  }
  const im = m.shots[i % m.shots.length];
  if (p.metric && i === 2) {
    const bars = p.metric
      .split(",")
      .map((s) => s.trim().match(/^([^=]+)=\s*(\d+(?:\.\d+)?)$/));
    if (bars.length >= 2 && bars.length <= 5 && bars.every(Boolean)) {
      const max = Math.max(...bars.map((a) => Number(a![2])), 1),
        step = d / bars.length;
      bars.forEach((v, j) => {
        type(
          v![1] + "   " + v![2],
          x + 10,
          y + step * j,
          b - 20,
          step * 0.48,
          Math.min(step * 0.4, b * 0.09),
        );
        box(
          x + 10,
          y + step * (j + 0.55),
          (((b - 20) * Number(v![2])) / max) * (film ? slide : 1),
          step * 0.17,
          ink,
          6,
        );
      });
      return;
    }
    box(x, y, b, d, p.accent, 18);
    type(
      p.metric,
      x + 32,
      y + d * 0.23,
      b - 64,
      d * 0.55,
      b * 0.22,
      light(p.accent) > 145 ? "#101114" : "#fff",
    );
  } else if (im) {
    const stack = p.route === 1 && p.mode > 0;
    if (stack) {
      for (let k = 2; k > 0; k--) {
        c.save();
        c.globalAlpha = 0.6 / k;
        c.translate(x + b / 2, y + d / 2);
        c.rotate(-k * 0.065 * slide);
        photo(
          m.shots[(i + k) % m.shots.length],
          -b * 0.45,
          -d * 0.47,
          b * 0.9,
          d * 0.9,
        );
        c.restore();
      }
      x += b * 0.05;
      b *= 0.9;
    }
    const zoom =
      p.mode === 0
        ? 1
        : film
          ? 1 + ease(clamp((u - 0.17) * 2.4)) * (p.eye ? 1.55 : 0.4)
          : p.route === 0
            ? [1, 1.68, 2.1, 2.6][p.mode]
            : 1;
    photo(
      im,
      x,
      y,
      b,
      d,
      zoom,
      p.eye ? [0.23, 0.85, 0.39][i] : 0.5,
      p.eye ? 0.32 : 0.5,
    );
    if (film && p.eye && u > 0.55 && i < 2) {
      const r = clamp((u - 0.55) * 4);
      c.save();
      c.globalAlpha = r;
      box(x + 18, y + d - 98, b - 36, 76, bg, 38);
      type(
        i ? "#8CFF2E" : "logo.svg",
        x + 56,
        y + d - 82,
        b - 100,
        55,
        42,
        ink,
      );
      c.restore();
    }
  } else {
    const count = [1, 4, 8, 12][p.mode];
    if (p.route === 0 && p.mode > 0) {
      for (let j = 0; j < count; j++) {
        c.strokeStyle = ink;
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(
          x + b / 2,
          y + d / 2,
          b * 0.47,
          d * 0.35,
          (j / count + u) * Math.PI,
          0,
          Math.PI * 2,
        );
        c.stroke();
      }
      box(x, y + d * 0.33, b, d * 0.34, bg);
    }
    c.save();
    c.beginPath();
    c.rect(x, y, b, d);
    c.clip();
    for (let k = p.route === 0 ? count - 1 : 0; k < count; k++) {
      c.globalAlpha = k === count - 1 ? 1 : 0.1 + (0.45 * k) / count;
      const offset = (k - count + 1) * (p.route + 1) * b * 0.026;
      type(
        p.brand,
        x - offset,
        y + d * 0.33 + offset + slide * 18,
        b,
        d * 0.6,
        b * 0.34,
        ink,
      );
    }
    c.restore();
  }
}
