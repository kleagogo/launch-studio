import { series } from "./series";
import type { Project, media } from "./director";
type Material = Awaited<ReturnType<typeof media>>;
const TAU = Math.PI * 2;
const sat = (x: number) => Math.max(0, Math.min(1, x));
const rgb = (s: string) =>
  [1, 3, 5].map((k) => parseInt(s.slice(k, k + 2), 16) || 0);
function luminance(s: string) {
  return rgb(s).reduce(
    (a, v, i) =>
      a +
      [0.2126, 0.7152, 0.0722][i] *
        (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4),
    0,
  );
}
function contrast(a: string, b: string) {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05;
  return Math.max(x / y, y / x);
}
const legible = (s: string) => (luminance(s) > 0.19 ? "#101012" : "#fffdf9");
function blend(a: string, b: string, t: number) {
  const bg = rgb(b);
  return (
    "#" +
    rgb(a)
      .map((v, j) =>
        Math.round(v + (bg[j] - v) * sat(t))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
export function render(
  canvas: HTMLCanvasElement,
  p: Project,
  m: Material,
  i: number,
  f: number,
  t = -1,
  im?: HTMLImageElement,
): void {
  const w = [1080, 1600, 1200, 1270][f],
    h = [1350, 900, 1200, 760][f];
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const c = canvas.getContext("2d")!;
  if (p.posts && composePlate(c, p, m, i, f, t)) return;
  if (i > 0) {
    series(c, p, m, i, f, t);
    return;
  }
  c.save();
  const wide = w > h,
    S = Math.min(w, h),
    pad = w * 0.058;
  const bg = p.ground,
    fg = legible(bg),
    ink = contrast(p.accent, bg) > 2.8 ? p.accent : blend(p.accent, fg, 0.66);
  const animated = t >= 0,
    progress = animated ? sat(t) : 0.5,
    enter = animated ? 1 - (1 - sat(t * 5)) ** 4 : 1;
  const shot = m.shots[i % m.shots.length],
    headline = (
      p.headlines?.[i] ||
      [p.hook, p.feature, p.result][i] ||
      p.brand
    ).trim();
  const face = p.typeface || "Onest",
    offset = ((p.offset || 0) * h) / 100;
  const seed = Array.from(p.brand).reduce(
    (v, l) => (v * 31 + l.charCodeAt(0)) >>> 0,
    33,
  );
  const content = [p.brand, p.feature, p.audience, p.hook].join(" ");
  function rect(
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
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  }
  function line(
    x: number,
    y: number,
    X: number,
    Y: number,
    width: number,
    color: string,
  ) {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = width;
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  function text(
    s: string,
    x: number,
    y: number,
    max: number,
    size: number,
    color = fg,
    mono = false,
  ) {
    c.save();
    c.font =
      "400 " + size + "px " + (mono ? "monospace" : face + ", sans-serif");
    c.letterSpacing = (mono ? 0.06 : -0.04) * size + "px";
    c.fillStyle = color;
    c.textBaseline = "middle";
    c.fillText(s, x, y, max);
    c.restore();
  }
  function signature() {
    if (m.logo) {
      const ratio = Math.min(
        (w * 0.23) / m.logo.width,
        (S * 0.067) / m.logo.height,
      );
      c.drawImage(
        m.logo,
        pad,
        S * 0.082 - (m.logo.height * ratio) / 2,
        m.logo.width * ratio,
        m.logo.height * ratio,
      );
    } else text(p.brand, pad, S * 0.082, w * 0.62, S * 0.047);
    const n = S * 0.024;
    for (let j = 0; j < 3; j++)
      rect(
        w - pad - n * (4 - j * 1.5),
        S * 0.082 - n * 0.2,
        n,
        n * 0.4,
        j === i ? ink : blend(fg, bg, 0.68),
      );
  }
  function title(
    x: number,
    y: number,
    width: number,
    height: number,
    maxSize: number,
    kind: number,
    align = "middle",
  ) {
    const chosen = kind === 0 && !p.typeface ? "Georgia" : face;
    const words = headline.split(/\s+/);
    let size = maxSize,
      rows: string[] = [];
    const font = (z: number) => {
      c.font =
        (kind === 2 ? "800 " : "400 ") +
        z +
        "px " +
        chosen +
        (chosen === "Georgia" ? ", serif" : ", sans-serif");
      c.letterSpacing =
        -(chosen === "monospace" ? 0.055 : kind === 2 ? 0.067 : 0.046) * z +
        "px";
    };
    c.save();
    const lead = kind === 2 ? 0.95 : 1.04;
    for (; size > 9; size *= 0.965) {
      font(size);
      rows = [""];
      for (const word of words) {
        const j = rows.length - 1,
          trial = (rows[j] + " " + word).trim();
        if (rows[j] && c.measureText(trial).width > width) rows.push(word);
        else rows[j] = trial;
      }
      if (
        rows.length * size * lead <= height &&
        rows.every((r) => c.measureText(r).width <= width)
      )
        break;
    }
    // Rebalance the last line to avoid orphan words in multi-line headlines.
    for (let j = rows.length - 1; j > 0; j--) {
      const previous = rows[j - 1].split(" "),
        candidate = previous.at(-1) + " " + rows[j];
      if (
        previous.length > 1 &&
        c.measureText(rows[j]).width < width * 0.37 &&
        c.measureText(candidate).width < width * 0.89
      ) {
        rows[j] = candidate;
        rows[j - 1] = previous.slice(0, -1).join(" ");
      }
    }
    const z = Math.min(
      size * (p.scale || 1),
      (width / Math.max(...rows.map((r) => c.measureText(r).width), 1)) * size,
      height / lead / rows.length,
    );
    font(z);
    c.textBaseline = "middle";
    const start =
      y +
      offset +
      (height - z * lead * rows.length) *
        (align === "bottom" ? 1 : align === "top" ? 0 : 0.5);
    rows.forEach((v, j) => {
      const a = animated ? 1 - (1 - sat(t * 6 - j * 0.13)) ** 4 : 1;
      const gap = width - c.measureText(v).width;
      const X = x + (kind === 2 && j % 2 ? gap * 0.96 : 0),
        Y = start + (j + 0.5) * z * lead;
      c.save();
      c.globalAlpha = a;
      c.translate(
        (1 - a) * (kind === 2 ? (j % 2 ? -1 : 1) * width * 0.36 : 0),
        (1 - a) * z * 0.35,
      );
      if (kind === 2) {
        c.strokeStyle = blend(ink, bg, 0.67);
        c.lineWidth = Math.max(1, z * 0.009);
        c.strokeText(v, X + z * 0.035, Y + z * 0.048, width);
      }
      c.fillStyle =
        kind !== 0 && rows.length > 1 && j === rows.length - 1 ? ink : fg;
      c.fillText(v, X, Y, width);
      c.restore();
    });
    c.restore();
  }
  function screenshot(x: number, y: number, B: number, D: number, angle = 0) {
    if (!shot) return;
    const scale =
      Math.min(B / shot.width, D / shot.height) * (0.91 + 0.09 * enter);
    const b = shot.width * scale,
      d = shot.height * scale;
    c.save();
    c.translate(x + B / 2, y + D / 2 + (1 - enter) * S * 0.07);
    c.rotate(angle);
    c.shadowBlur = 0.055 * S;
    c.shadowColor = "#0005";
    c.shadowOffsetY = 0.023 * S;
    rect(-b / 2, -d / 2, b, d, bg, S * 0.016);
    c.shadowColor = "transparent";
    c.beginPath();
    c.roundRect(-b / 2, -d / 2, b, d, S * 0.016);
    c.clip();
    c.drawImage(shot, -b / 2, -d / 2, b, d);
    c.restore();
  }
  // Motifs live on a centered square grid. They represent categories, never synthetic customer data.
  function motif(X: number, Y: number, size: number) {
    c.save();
    c.translate(X, Y);
    c.scale(size / 1000, size / 1000);
    c.lineCap = "round";
    const theta = progress * TAU + i * 1.9,
      phase = Math.sin(theta),
      middle = blend(ink, bg, 0.53);
    const painted = legible(ink);
    if (/10x\.ing/i.test(p.url + " " + p.brand)) {
      // Four distribution channels with the co-founder in the middle.
      for (let j = 0; j < 4; j++) {
        const a = (TAU * (j + 0.5)) / 4 + 0.1 * phase;
        const x = 427 * Math.cos(a),
          y = 427 * Math.sin(a);
        line(0, 0, x, y, 5, middle);
        const v = (progress + j * 0.25) % 1;
        dot(x * v, y * v, 14, ink);
        dot(x, y, 105, bg);
        dot(x, y, 95, ["#98b69f", "#aaaabb", "#d7ab94", "#cd9aaa"][j]);
        c.save();
        c.textAlign = "center";
        text(
          ["SEO", "Social", "Outbound", "Community"][j],
          x,
          y,
          155,
          37,
          "#15141c",
        );
        c.restore();
      }
      c.save();
      c.translate(0, phase * 18);
      line(0, -113, 0, -200, 14, fg);
      dot(0, -204, 21, ink);
      rect(-214, -48, 428, 96, fg, 29);
      rect(-176, -140, 352, 280, ink, 86);
      rect(-139, -85, 278, 135, painted, 65);
      for (const x of [-55, 55]) rect(x - 14, -49, 28, 63, ink, 14);
      line(-27, 93, 27, 93, 10, painted);
      c.restore();
    } else if (
      /garden|plant|leaf|agricultur|flower|botanic|growth|nature|herb/i.test(
        content,
      )
    ) {
      c.rotate(-0.16 + phase * 0.06);
      for (let j = 0; j < 15; j++) {
        c.save();
        c.rotate((j * TAU) / 15);
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-150, -190, -60, -330, 0, -464);
        c.bezierCurveTo(142, -254, 89, -80, 0, 0);
        c.fillStyle = blend(ink, bg, 0.055 * j);
        c.fill();
        line(0, -67, 0, -376, 3, bg);
        c.restore();
      }
      dot(0, 0, 96, fg);
      dot(0, 0, 56, bg);
    } else if (
      /coffee|kitchen|restaur|meal|recipe|baker|food|dining/i.test(content)
    ) {
      for (let j = 0; j < 6; j++) dot(0, 0, 448 - j * 24, j % 2 ? bg : ink);
      dot(0, 0, 288, blend(ink, bg, 0.9));
      c.rotate(0.45 + 0.12 * phase);
      for (let j = 0; j < 8; j++) {
        c.rotate(TAU / 8);
        c.beginPath();
        c.moveTo(0, -25);
        c.arc(0, 0, 246, -Math.PI * 0.605, -Math.PI * 0.395);
        c.closePath();
        c.fillStyle = j % 3 ? ink : fg;
        c.fill();
      }
    } else if (
      /bookings?|scheduling|appointment|calendar|time track/i.test(content)
    ) {
      for (let j = 0; j < 60; j++) {
        c.rotate(TAU / 60);
        line(
          0,
          -445,
          0,
          j % 5 ? -422 : -375,
          j % 5 ? 6 : 14,
          j % 5 ? middle : fg,
        );
      }
      c.rotate(theta);
      line(0, 0, 0, -339, 30, ink);
      c.rotate(-2);
      line(0, 0, 0, -235, 52, fg);
      dot(0, 0, 43, ink);
    } else if (
      /invoice|finance|bank|payment|budget|payroll|accounting|money|commerce/i.test(
        content,
      )
    ) {
      c.rotate(-0.21);
      for (let j = 0; j < 8; j++) {
        const y = 320 - 85 * j - (phase + 1) * j * 4;
        c.fillStyle = j === 7 ? ink : blend(bg, ink, 0.17 + j * 0.07);
        c.beginPath();
        c.ellipse(0, y, 350, 137, 0, 0, TAU);
        c.fill();
        c.strokeStyle = bg;
        c.lineWidth = 8;
        c.stroke();
        if (j === 7) {
          c.beginPath();
          c.ellipse(0, y, 252, 95, 0, 0, TAU);
          c.strokeStyle = painted;
          c.stroke();
        }
      }
    } else if (
      /developer|software|framework|api\b|code|compiler|frontend|deployment|infrastructure/i.test(
        content,
      )
    ) {
      c.rotate(-0.08 + phase * 0.05);
      for (let j = 0; j < 9; j++) {
        c.save();
        c.translate(0, 240 - j * 58);
        c.scale(0.93, 0.49);
        c.rotate(Math.PI * 0.25);
        rect(-271, -271, 542, 542, blend(bg, ink, 0.17 + j * 0.1), 32);
        c.lineWidth = 10;
        c.strokeStyle = bg;
        c.stroke();
        if (j === 8) {
          c.rotate(-Math.PI * 0.25);
          line(-110, -80, -192, 0, 30, painted);
          line(-192, 0, -110, 80, 30, painted);
          line(110, -80, 192, 0, 30, painted);
          line(192, 0, 110, 80, 30, painted);
          line(-50, 122, 50, -122, 28, painted);
        }
        c.restore();
      }
    } else if (
      /health|music|voice|sound|podcast|audio|sleep|meditat|workout|fitness|heart/i.test(
        content,
      )
    ) {
      for (let j = -20; j <= 20; j++) {
        const h =
          (46 + Math.abs(Math.cos(theta + j * 0.22)) * 380) *
          Math.exp((-j * j) / 190);
        line(j * 22, -h, j * 22, h, 14, j % 6 ? ink : fg);
      }
    } else if (
      /teacher|course|student|reading|book|writing|creative|design|lesson|paper|photo/i.test(
        content,
      )
    ) {
      for (let j = 0; j < 12; j++) {
        c.save();
        c.translate(0, 225);
        c.rotate((j - 5.5) * (0.17 + 0.03 * phase));
        rect(-174, -621, 348, 722, blend(bg, ink, 0.16 + j * 0.07), 14);
        c.strokeStyle = bg;
        c.lineWidth = 6;
        c.stroke();
        c.restore();
      }
    } else {
      // Brand-seeded rosette: distinct facets and pitch for unfamiliar projects.
      const N = 12 + (seed % 19);
      for (let j = 0; j < N; j++) {
        c.rotate(TAU / N);
        const b = 70 + (seed % 80),
          l = 329 + 68 * Math.cos(theta + ((j * TAU) / N) * ((seed % 4) + 1));
        rect(-b / 2, -l - 60, b, l, blend(ink, fg, (j / N) * 0.72), b / 2);
      }
      dot(0, 0, 85, bg);
    }
    c.restore();
  }
  rect(0, 0, w, h, bg);
  // Plan the scene around the product's physical metaphor. The same geometry
  // is sampled continuously by the film and at a fixed moment for social posts.
  const context = p.url + " " + content;
  const plants =
    /garden|watering|houseplant|plant care|florist|horticulture/i.test(context);
  const tech =
    /vite\.dev|frontend|dev server|bundler|compiler|developer tool|SDK\b/i.test(
      context,
    );
  const channels = /10x\.ing|outreach|distribution|marketing co-founder/i.test(
    context,
  );
  const payments =
    /stripe\.com|payments?|checkout|invoic|bookkeep|payroll/i.test(context);
  const schedule = /calendly|booking|calendar|scheduling|appointment/i.test(
    context,
  );
  const time = progress * TAU;
  // The cover on each channel has a distinct editorial role.
  if (!animated && f === 1) {
    signature();
    const n = 7 + Math.min(16, Math.floor((p.density || 12) / 2));
    if (tech || plants || channels) {
      for (let j = 0; j < n; j++) {
        const x = w * (0.59 + (0.34 * j) / n),
          y = h * (0.24 + j * 0.032);
        if (tech)
          line(
            x,
            y,
            x + w * (0.05 + 0.016 * Math.cos(j)),
            y,
            w * 0.01,
            j === 4 ? ink : blend(ink, bg, 0.49),
          );
        else if (plants)
          dot(
            x,
            h * (0.45 + 0.17 * Math.sin(j * 0.5)),
            S * (0.012 + j * 0.0024),
            blend(ink, bg, (j / n) * 0.7),
          );
        else
          line(
            x,
            h * 0.22,
            w * 0.78,
            h * 0.68,
            S * 0.006,
            blend(ink, bg, (j / n) * 0.75),
          );
      }
    } else
      for (let j = 0; j < n; j++) {
        const left = w * (0.59 + (j * 0.36) / n),
          right = left + (w * 0.27) / n;
        line(
          left,
          h * 0.16,
          right,
          h * (0.2 + 0.49 * Math.abs(Math.cos(j * 0.36 + seed))),
          w * 0.01,
          blend(bg, ink, 0.2 + (0.8 * j) / n),
        );
      }
    title(pad, h * 0.18, 0.49 * w, h * 0.66, S * 0.136, 2);
    if (shot && m.shots.length > 3)
      screenshot(w * 0.57, h * 0.36, w * 0.37, h * 0.52);
    else text(p.brand, w * 0.59, h * 0.86, w * 0.35, S * 0.068, ink);
    c.restore();
    return;
  }
  if (!animated && f === 2) {
    signature();
    title(pad, h * 0.16, w - 2 * pad, h * 0.39, S * 0.115, 1);
    line(pad, h * 0.616, w - pad, h * 0.616, 3, ink);
    const by = p.kind === "idea" ? "EARLY CONCEPT" : "PRODUCT NOTE";
    text(by, pad, h * 0.695, w * 0.38, S * 0.025, ink, true);
    text(p.audience || p.brand, pad, h * 0.796, w * 0.46, S * 0.042);
    if (shot && m.shots.length > 4)
      screenshot(w * 0.55, h * 0.655, w * 0.39, h * 0.3);
    else if (tech || channels || plants) {
      for (let j = 0; j < 5; j++) {
        const x = w * (0.56 + 0.08 * j),
          y = h * 0.803;
        if (tech)
          rect(
            x,
            y - 0.092 * S,
            S * 0.048,
            S * (0.06 + j * 0.038),
            j === 4 ? ink : blend(ink, bg, 0.45),
            S * 0.009,
          );
        else if (channels) {
          line(x, y - 0.092 * S, w * 0.75, y + 0.09 * S, S * 0.004, ink);
          dot(x, y - 0.092 * S, S * 0.017, fg);
        } else dot(x, y, S * (0.01 + 0.007 * j), ink);
      }
    } else
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) * S * 0.042;
        c.strokeStyle = blend(ink, bg, j * 0.12);
        c.lineWidth = S * 0.006;
        c.beginPath();
        c.ellipse(
          w * 0.755,
          h * 0.794,
          k,
          k * 0.54,
          ((seed % 5) + j) * 0.5,
          0,
          TAU,
        );
        c.stroke();
      }
    c.restore();
    return;
  }
  if (!animated && f === 3) {
    signature();
    const side = p.focus === "left",
      x = side ? w * 0.55 : pad,
      b = side ? pad : w * 0.536;
    title(x, h * 0.22, w * 0.39, h * 0.5, S * 0.11, 0);
    text(p.next || p.brand, x, h * 0.84, w * 0.385, S * 0.036, ink);
    rect(b, h * 0.17, w * 0.41, h * 0.725, blend(bg, ink, 0.13), S * 0.04);
    if (shot) screenshot(b + w * 0.012, h * 0.195, w * 0.386, h * 0.675);
    else {
      for (let j = 0; j < 3; j++) {
        const y = h * (0.25 + j * 0.21);
        rect(b + w * 0.027, y, w * 0.35, h * 0.155, bg, S * 0.023);
        dot(b + w * 0.067, y + h * 0.077, S * 0.029, ink);
        text(
          p.story?.[j] || p.headlines?.[j] || p.brand,
          b + w * 0.1,
          y + h * 0.078,
          w * 0.245,
          S * 0.032,
        );
      }
    }
    c.restore();
    return;
  }
  if (p.reference) {
    const R = p.reference;
    const paper = contrast(bg, p.accent) > 3 ? p.accent : ink;
    const sweep = animated ? enter : 1;
    const mark = (x: number, y: number, d: number) => {
      if (shot) screenshot(x - d * 0.55, y - d * 0.425, d * 1.1, d * 0.85);
      else motif(x, y, d * 0.92 * sweep);
    };
    if (R === "label") {
      // A printed border and an edition seal stay anchored as the subject changes.
      for (const inset of [0.026, 0.038]) {
        c.lineWidth = S * (inset < 0.03 ? 0.004 : 0.0016);
        c.strokeStyle = paper;
        c.beginPath();
        c.roundRect(
          S * inset,
          S * inset,
          w - 2 * S * inset,
          h - 2 * S * inset,
          S * 0.055,
        );
        c.stroke();
      }
      signature();
      const x = wide ? w * 0.73 : w * 0.5,
        y = h * (wide ? 0.52 : 0.35),
        d = S * (wide ? 0.63 : 0.54);
      c.save();
      c.translate(x, y);
      c.rotate(0.045 * Math.sin(time));
      c.strokeStyle = paper;
      c.lineWidth = S * 0.002;
      c.beginPath();
      c.ellipse(0, 0, d * 0.57, d * 0.5, 0, 0, TAU);
      c.stroke();
      c.restore();
      mark(x, y, d * 0.87);
      title(
        w * 0.085,
        h * (wide ? 0.25 : 0.61),
        w * (wide ? 0.385 : 0.67),
        h * (wide ? 0.52 : 0.258),
        S * 0.112,
        0,
      );
      const seal = w * 0.84;
      dot(seal, h * 0.83, S * 0.061, paper);
      c.save();
      c.translate(seal, h * 0.83);
      c.rotate(-0.16);
      c.textAlign = "center";
      text("0" + (i + 1), 0, 0, S * 0.087, S * 0.038, legible(paper), true);
      c.restore();
      line(w * 0.085, h * 0.9, w * 0.72, h * 0.9, S * 0.002, paper);
    } else if (R === "stage") {
      const y = wide ? 0.53 : 0.66;
      c.save();
      c.translate(w * 0.5, h * y);
      c.scale(1, 0.72);
      const halo = c.createRadialGradient(0, 0, 0, 0, 0, w * 0.68);
      halo.addColorStop(0, blend(bg, p.accent, 0.68));
      halo.addColorStop(0.7, blend(bg, p.accent, 0.18));
      halo.addColorStop(1, bg);
      rect(-w, -h * 1.5, w * 2, h * 3, bg);
      c.fillStyle = halo;
      c.fillRect(-w, -h * 1.5, w * 2, h * 3);
      c.restore();
      for (let j = 0; j < 2; j++) {
        const X = (j ? 1 : -1) * w * (0.18 + 0.235 * sweep) + w * 0.5;
        rect(X, h * 0.17, w * 0.003, h * 0.73, blend(bg, paper, 0.46));
      }
      signature();
      title(
        w * 0.11,
        h * 0.16,
        w * (wide ? 0.41 : 0.78),
        h * (wide ? 0.65 : 0.23),
        S * 0.119,
        1,
      );
      mark(
        w * (wide ? 0.71 : 0.5),
        h * (wide ? 0.54 : 0.64),
        S * (wide ? 0.61 : 0.56),
      );
    } else if (R === "ink") {
      for (let k = 0; k < 95; k++) {
        const ratio = k / 95;
        c.strokeStyle = blend(bg, paper, 0.035 + 0.13 * ratio);
        c.lineWidth = S * 0.001;
        c.beginPath();
        c.moveTo(0, h * (0.78 + ratio * 0.25));
        c.bezierCurveTo(
          w * 0.44,
          h * 0.83,
          w * (0.77 + 0.065 * Math.sin(time)),
          h * (0.21 + ratio * 0.25),
          w,
          h * (0.17 + 0.28 * ratio),
        );
        c.stroke();
      }
      signature();
      title(
        pad,
        h * 0.195,
        w * (wide ? 0.51 : 0.87),
        h * (wide ? 0.57 : 0.33),
        S * 0.133,
        0,
      );
      if (shot)
        mark(w * (wide ? 0.77 : 0.66), h * (wide ? 0.53 : 0.737), S * 0.48);
      else {
        const x = w * (wide ? 0.78 : 0.7),
          y = h * (wide ? 0.42 : 0.65);
        for (let k = 0; k < 5; k++)
          dot(x, y, S * 0.014 * (6 - k), blend(bg, paper, 0.04 * (k + 1)));
        dot(x, y, S * 0.012, paper);
      }
      line(pad, h * 0.851, pad + S * 0.16 * sweep, h * 0.851, S * 0.002, paper);
      text(p.next || p.brand, pad, h * 0.9, w * 0.71, S * 0.034, fg);
    } else if (R === "frame") {
      signature();
      for (let j = 0; j < 4; j++) {
        c.save();
        c.translate(
          w * (j % 2 ? 0.91 : 0.089),
          h * (j < 2 ? 0.23 : 0.77) + Math.sin(time + j) * S * 0.02,
        );
        c.rotate((j % 2 ? 1 : -1) * 0.14);
        const b = S * 0.09;
        rect(
          -b * 0.5,
          -b * 0.5,
          b,
          b,
          blend(bg, paper, 0.13 + j * 0.04),
          b * 0.22,
        );
        for (let l = 0; l <= j; l++)
          line(
            -b * 0.22,
            b * (l - j / 2) * 0.13,
            b * 0.22,
            b * (l - j / 2) * 0.13,
            b * 0.04,
            paper,
          );
        c.restore();
      }
      title(w * 0.16, h * 0.15, w * 0.68, h * 0.25, S * 0.105, 2);
      mark(w * 0.5, h * 0.68, S * (wide ? 0.55 : 0.61));
    } else if (R === "spot") {
      const x = w * (wide ? 0.76 : 0.71),
        y = h * (wide ? 0.5 : 0.31);
      dot(x, y, S * (wide ? 0.32 : 0.256) * sweep, blend(bg, paper, 0.27));
      mark(x, y, S * (wide ? 0.66 : 0.51));
      signature();
      title(
        pad,
        h * (wide ? 0.22 : 0.5),
        w * (wide ? 0.49 : 0.87),
        h * (wide ? 0.45 : 0.26),
        S * 0.12,
        0,
      );
      const chip = Math.min(w * 0.74, S * 0.57);
      rect(pad, h * 0.8, chip, S * 0.09, paper, S * 0.045);
      c.save();
      c.textAlign = "center";
      text(
        p.next || p.brand,
        pad + chip / 2,
        h * 0.8 + S * 0.045,
        chip * 0.87,
        S * 0.033,
        legible(paper),
      );
      c.restore();
    } else {
      signature();
      const b = S * 0.17;
      c.save();
      c.translate(w * 0.5, h * 0.25);
      c.rotate((1 - sweep) * 0.45);
      for (let j = 0; j < 4; j++) {
        c.rotate(TAU / 4);
        rect(
          b * 0.04,
          b * 0.04,
          b * 0.39,
          b * 0.39,
          blend(bg, paper, 0.34 + j * 0.22),
          b * 0.055,
        );
      }
      c.restore();
      title(
        w * 0.09,
        h * 0.39,
        w * 0.82,
        h * (shot ? 0.26 : 0.42),
        S * 0.166,
        2,
      );
      if (shot) screenshot(w * 0.24, h * 0.68, w * 0.52, h * 0.27);
      else rect(w * 0.09, h * 0.9, w * 0.82 * sweep, S * 0.01, paper);
    }
    c.restore();
    return;
  }
  const variant = ((p.mode || 0) + i) % 3;
  if (!shot && !im && p.route === 0 && payments) {
    for (let k = 0; k < 110; k++) {
      const n = k / 110;
      c.beginPath();
      c.moveTo(w * (0.42 + 0.58 * n), -h * 0.1);
      c.bezierCurveTo(
        w * (0.14 + 0.15 * Math.sin(time + n)),
        h * (0.5 + 0.25 * n),
        w * (1.15 - n * 0.35),
        h * (0.17 + 0.24 * n),
        w * 1.1,
        h * (0.45 + 0.53 * n),
      );
      c.strokeStyle = blend(ink, n > 0.62 ? fg : bg, Math.abs(0.62 - n) * 1.3);
      c.lineWidth = S * 0.013;
      c.stroke();
    }
    signature();
    title(pad, h * 0.51, w * 0.69, h * 0.41, S * 0.12, 0, "bottom");
  } else if (!shot && !im && p.route === 0 && tech) {
    signature();
    for (let j = 0; j < 32; j++) {
      const z = ((j / 32 + progress * 0.18) % 1) ** 2;
      const x = w * (0.71 - 0.36 * z),
        y = h * (0.52 - 0.76 * z);
      c.beginPath();
      c.roundRect(x, y, w * (0.03 + 0.9 * z), h * (0.04 + 1.6 * z), S * 0.02);
      c.lineWidth = 1 + z * 2;
      c.strokeStyle = blend(bg, ink, 0.1 + 0.8 * z);
      c.stroke();
    }
    rect(0, h * 0.21, w * 0.69, h * 0.54, bg);
    text(
      "> " + p.brand.toLowerCase(),
      pad,
      h * 0.26,
      w * 0.51,
      S * 0.03,
      ink,
      true,
    );
    title(pad, h * 0.32, w * 0.61, h * 0.4, S * 0.093, 0);
    text(
      ["01 / SOURCE", "02 / BUILD", "03 / PREVIEW"][i],
      pad,
      h * 0.91,
      w * 0.8,
      S * 0.024,
      fg,
      true,
    );
  } else if (!shot && !im && p.route === 0 && channels) {
    // A broadcast spreads outwards. No data or implied performance figures.
    const x = w * 0.79,
      y = h * 0.68;
    for (let k = 0; k < 22; k++) {
      const r = ((k + progress * 2) % 22) / 22;
      c.beginPath();
      c.arc(x, y, r * S * 0.63, 0, TAU);
      c.strokeStyle = blend(ink, bg, r * 0.94);
      c.lineWidth = S * (1 - r) * 0.017;
      c.stroke();
    }
    dot(x, y, S * 0.033, fg);
    signature();
    title(pad, h * 0.18, w * 0.66, h * 0.32, S * 0.115, 0);
    text(
      ["OUTBOUND", "COMMUNITY", "SOCIAL"][i],
      pad,
      h * 0.91,
      w * 0.5,
      S * 0.026,
      ink,
      true,
    );
  } else if (!shot && p.route === 1 && plants && !p.metric) {
    signature();
    const base = h * 0.9;
    for (let j = 0; j < 5; j++) {
      const x = w * (0.15 + 0.17 * j),
        height =
          S *
          (0.26 + 0.2 * Math.abs(Math.sin(j * 3.8 + i))) *
          (0.8 + 0.2 * enter);
      const sway = S * 0.021 * Math.sin(time + j);
      line(x, base, x + sway, base - height, S * 0.003, ink);
      for (let k = 1; k <= 6; k++) {
        const side = k % 2 ? -1 : 1;
        c.save();
        c.translate(x + (sway * k) / 6, base - (height * k) / 6);
        c.rotate(side * 0.9);
        const len = S * (0.053 + 0.012 * Math.sin(j + k + time));
        c.beginPath();
        c.ellipse(0, -len, len * 0.42, len, 0, 0, TAU);
        c.fillStyle = blend(ink, bg, ((j + k) % 4) * 0.16);
        c.fill();
        c.restore();
      }
    }
    line(pad, base, w - pad, base, S * 0.003, ink);
    title(pad, h * 0.15, w * 0.87, h * (wide ? 0.19 : 0.25), S * 0.092, 1);
  } else if (!shot && p.route === 2 && schedule) {
    signature();
    const edge = h * 0.54;
    for (let j = 0; j < 7; j++) {
      const x = pad + (j * (w - 2 * pad)) / 7,
        B = (w - 2 * pad) / 7;
      text(
        ["M", "T", "W", "T", "F", "S", "S"][j],
        x + B * 0.38,
        edge,
        B * 0.8,
        S * 0.04,
      );
      for (let k = 0; k < 3; k++)
        rect(
          x,
          edge + S * (0.045 + k * 0.094),
          B * 0.96,
          S * 0.085,
          (j + 2 * k + i) % 7 === 0 ? ink : blend(fg, bg, 0.87),
          S * 0.014,
        );
    }
    title(pad, h * 0.13, w * 0.87, h * 0.3, S * 0.121, 2);
  } else if (!shot && p.route === 2 && plants) {
    signature();
    for (let j = 0; j < 7; j++) {
      const x = w * (0.03 + j * 0.16),
        y = h * (j % 2 ? 0.9 : 0.85);
      motif(x, y, S * (0.19 + 0.065 * Math.sin(time + j + i)));
    }
    title(pad, h * 0.18, w * 0.88, h * 0.48, S * 0.172, 2);
  } else if (!shot && p.route === 2 && tech) {
    signature();
    const margin = w * 0.11;
    rect(pad, h * 0.23, w - 2 * pad, h * 0.55, blend(bg, fg, 0.06), S * 0.03);
    for (let k = 0; k < 3; k++)
      dot(
        margin + k * S * 0.036,
        h * 0.276,
        S * 0.009,
        blend(fg, bg, 0.18 * k),
      );
    title(margin, h * 0.33, w - 2 * margin, h * 0.365, S * 0.134, 2);
    if (progress < 0.7)
      rect(w - margin - S * 0.03, h * 0.72, S * 0.03, S * 0.009, ink);
  } else if (!shot && !im && variant === 1 && p.route === 0) {
    signature();
    title(pad, h * 0.16, w * 0.86, h * 0.31, S * 0.115, 0);
    for (let j = 0; j < 3; j++) motif(w * (0.14 + j * 0.36), h * 0.79, S * 0.4);
  } else if (p.route === 0) {
    if (im?.naturalWidth) {
      const zoom =
        Math.max(w / im.width, h / im.height) *
        (1.02 + 0.1 * progress + 0.05 * i);
      const W = im.width * zoom,
        H = im.height * zoom;
      c.drawImage(
        im,
        (w - W) * (0.3 + 0.2 * i),
        (h - H) * (0.44 + 0.08 * progress),
        W,
        H,
      );
    } else
      motif(
        w * (p.focus === "left" ? 0.34 : p.focus === "center" ? 0.5 : 0.72),
        h * 0.42,
        S * 0.94,
      );
    const g = c.createLinearGradient(0, 0, wide ? w : 0, wide ? 0 : h);
    g.addColorStop(0, bg + (wide ? "f8" : "a0"));
    g.addColorStop(0.38, bg + (wide ? "d9" : "08"));
    g.addColorStop(0.67, bg + (wide ? "33" : "bb"));
    g.addColorStop(1, bg + (wide ? "02" : "ff"));
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const shade = c.createLinearGradient(0, 0, 0, S * 0.23);
    shade.addColorStop(0, bg + "da");
    shade.addColorStop(1, bg + "00");
    c.fillStyle = shade;
    c.fillRect(0, 0, w, S * 0.23);
    signature();
    if (shot)
      screenshot(
        wide ? w * 0.55 : pad,
        h * 0.16,
        wide ? w * 0.41 : w - 2 * pad,
        h * (wide ? 0.68 : 0.39),
        -0.025,
      );
    const base = h - S * 0.096;
    rect(pad, base, w * 0.085, S * 0.011, ink);
    title(
      pad,
      base - h * (wide ? 0.61 : 0.36),
      wide ? w * 0.462 : w - 2 * pad,
      h * (wide ? 0.55 : 0.32),
      S * 0.14,
      0,
      "bottom",
    );
  } else if (p.route === 1) {
    signature();
    const X = wide ? w * 0.737 : w * 0.5,
      Y = wide ? h * 0.54 : h * 0.7,
      size = wide ? w * 0.46 : h * 0.51;
    title(
      pad,
      wide ? h * 0.22 : h * 0.135,
      wide ? w * 0.405 : w - pad * 2,
      wide ? h * 0.57 : h * 0.26,
      S * 0.112,
      1,
    );
    if (shot) {
      c.save();
      c.globalAlpha = 0.22;
      motif(X, Y, size);
      c.restore();
      screenshot(X - size * 0.48, Y - size * 0.42, size * 0.96, size * 0.84);
    } else if (i === 2 && p.metric) {
      rect(
        X - size * 0.46,
        Y - size * 0.37,
        size * 0.92,
        size * 0.74,
        ink,
        0.05 * size,
      );
      c.save();
      c.textAlign = "center";
      const parts = p.metric.split(",").slice(0, 5);
      parts.forEach((s, j) =>
        text(
          s,
          X,
          Y + (j - (parts.length - 1) / 2) * size * 0.125,
          size * 0.78,
          size * (parts.length === 1 ? 0.14 : 0.078),
          legible(ink),
        ),
      );
      c.restore();
    } else motif(X, Y, size * enter);
  } else {
    signature();
    const top = S * 0.17,
      base = h - S * 0.119;
    const side = wide && !!shot;
    const bottom = shot && !wide ? h * 0.51 : base - S * 0.045;
    title(pad, top, side ? w * 0.49 : w - pad * 2, bottom - top, S * 0.234, 2);
    if (shot)
      screenshot(
        side ? w * 0.6 : pad,
        side ? top : h * 0.545,
        side ? w * 0.355 : w - 2 * pad,
        side ? h * 0.64 : h * 0.325,
      );
    const n = (seed % 33) + 25;
    const step = (w - pad * 2) / n;
    for (let j = 0; j < n; j++) {
      const shift = Math.sin(progress * TAU + j * 0.155 + i);
      line(
        pad + j * step,
        base,
        pad + j * step + shift * step * 0.67,
        base + S * 0.054,
        step * 0.23,
        j % 7 ? ink : fg,
      );
    }
  }
  c.restore();
}

// Keep typography, brand marks and product evidence outside generated pixels.
function composePlate(
  c: CanvasRenderingContext2D,
  p: Project,
  m: Material,
  i: number,
  f: number,
  t: number,
) {
  const index = f * 3 + i,
    post = p.posts?.[index],
    proof = f === 3 && m.shots.length > 0;
  const source = proof ? m.shots[i % m.shots.length] : m.plates?.[index];
  if (!post || !source) return false;
  const { width: w, height: h } = c.canvas,
    wide = w > h,
    s = Math.min(w, h),
    pad = s * 0.066;
  const fg = legible(p.ground),
    accent = contrast(p.accent, p.ground) > 3 ? p.accent : fg;
  const layout = proof ? "frame" : post.layout;
  const progress = t < 0 ? 1 : 1 - Math.pow(1 - sat(t * 4), 4);
  c.save();
  c.fillStyle = p.ground;
  c.fillRect(0, 0, w, h);
  const bleed = layout === "bleed",
    inset = layout === "frame" ? pad : 0;
  const x = bleed ? 0 : wide ? w * 0.49 : inset,
    y = bleed ? 0 : wide ? inset : h * 0.39;
  const a = w - x - (bleed ? 0 : inset),
    b = h - y - (bleed ? 0 : inset);
  c.save();
  c.beginPath();
  c.roundRect(x, y, a, b, inset * 0.4);
  c.clip();
  const scale =
    (proof ? Math.min : Math.max)(a / source.width, b / source.height) *
    (proof ? 1 : 1 + 0.06 * (1 - progress));
  const sw = source.width * scale,
    sh = source.height * scale;
  c.drawImage(source, x + (a - sw) / 2, y + (b - sh) / 2, sw, sh);
  c.restore();
  if (bleed) {
    const fade = c.createLinearGradient(
      0,
      0,
      wide ? w * 0.83 : 0,
      wide ? 0 : h * 0.75,
    );
    fade.addColorStop(0, p.ground);
    fade.addColorStop(0.52, p.ground + "e8");
    fade.addColorStop(1, p.ground + "00");
    c.fillStyle = fade;
    c.fillRect(0, 0, w, h);
  }
  c.fillStyle = accent;
  c.fillRect(pad, pad, s * 0.046, s * 0.009);
  c.textBaseline = "top";
  c.fillStyle = fg;
  c.font = "600 " + s * 0.027 + "px Onest, sans-serif";
  if (m.logo) {
    const z = Math.min((w * 0.27) / m.logo.width, (s * 0.05) / m.logo.height);
    c.drawImage(
      m.logo,
      pad,
      pad + s * 0.023,
      m.logo.width * z,
      m.logo.height * z,
    );
  } else c.fillText(p.brand, pad, pad + s * 0.024, w * 0.39);
  const limit = wide ? w * 0.41 : w - 2 * pad,
    space = wide ? h * 0.61 : h * 0.215;
  let size = s * 0.128,
    lines: string[] = [];
  do {
    c.font = "600 " + size + 'px "' + (p.typeface || "Onest") + '", sans-serif';
    lines = [""];
    for (const word of post.headline.split(/\s+/)) {
      const k = lines.length - 1,
        trial = (lines[k] + " " + word).trim();
      if (lines[k] && c.measureText(trial).width > limit) lines.push(word);
      else lines[k] = trial;
    }
    if (
      lines.length * size * 1.04 <= space &&
      lines.every((l) => c.measureText(l).width <= limit)
    )
      break;
    size *= 0.945;
  } while (size > 10);
  const top = wide ? (h - lines.length * size * 1.04) * 0.55 : h * 0.145;
  lines.forEach((l, j) =>
    c.fillText(
      l,
      pad,
      top + j * size * 1.04 + s * 0.045 * (1 - progress),
      limit,
    ),
  );
  c.restore();
  return true;
}
