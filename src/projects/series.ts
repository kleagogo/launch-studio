import type { Project, media } from "./director";
type Material = Awaited<ReturnType<typeof media>>;
const tau = Math.PI * 2;
const channels = (s: string) =>
  [1, 3, 5].map((k) => parseInt(s.substring(k, k + 2), 16) || 0);
function mix(a: string, b: string, t: number) {
  const B = channels(b);
  return (
    "#" +
    channels(a)
      .map((v, j) =>
        Math.round(v + t * (B[j] - v))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function lum(s: string) {
  return (
    0.05 +
    channels(s).reduce(
      (a, v, j) =>
        a +
        [0.2126, 0.7152, 0.0722][j] *
          (v < 11 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4),
      0,
    )
  );
}
const opposite = (s: string) => (lum(s) > 0.24 ? "#101012" : "#fffdf7");
export function series(
  c: CanvasRenderingContext2D,
  p: Project,
  m: Material,
  i: number,
  f: number,
  t: number,
): void {
  const w = c.canvas.width,
    h = c.canvas.height,
    pad = 0.057 * w,
    s = Math.min(w, h);
  const bg = p.ground,
    fg = opposite(bg),
    ratio = lum(bg) / lum(p.accent),
    ink = ratio > 3 || ratio < 1 / 3 ? p.accent : mix(fg, p.accent, 0.32);
  const alt = opposite(ink),
    soft = mix(bg, ink, 0.17);
  const title =
    p.headlines?.[i] || (i === 1 ? p.feature : p.result) || p.hook || p.brand;
  const shot =
      t >= 0 || f === 3 || (f === 0 && i === 1) || (f === 2 && i === 2)
        ? m.shots[i % m.shots.length]
        : undefined,
    phase = t < 0 ? 0.45 : Math.max(0, Math.min(1, t)),
    entrance = t < 0 ? 1 : 1 - (1 - Math.min(phase * 5, 1)) ** 4;
  const angle = tau * phase + f * 0.79,
    spin = Math.sin(angle);
  const face = p.typeface || "Onest";
  const topic = [p.url, p.brand, p.feature, p.audience].join(" ");
  const hash = Array.from(p.brand).reduce(
    (v, k) => (v * 33 + k.charCodeAt(0)) >>> 0,
    15,
  );
  c.save();
  c.lineCap = "round";
  c.textBaseline = "middle";
  function rect(
    x: number,
    y: number,
    b: number,
    d: number,
    color: string,
    r = 0,
  ) {
    c.beginPath();
    c.roundRect(x, y, b, d, r);
    c.fillStyle = color;
    c.fill();
  }
  function dot(x: number, y: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function rule(
    x: number,
    y: number,
    X: number,
    Y: number,
    color: string,
    z: number,
  ) {
    c.strokeStyle = color;
    c.lineWidth = z;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  function label(
    value: string,
    x: number,
    y: number,
    b: number,
    z: number,
    color: string,
    center = false,
  ) {
    c.save();
    c.textAlign = center ? "center" : "left";
    c.fillStyle = color;
    c.font = "400 " + z + "px " + face + ", sans-serif";
    c.letterSpacing = -z * 0.036 + "px";
    c.fillText(value, x, y, b);
    c.restore();
  }
  function heading(
    x: number,
    y: number,
    b: number,
    d: number,
    max: number,
    color = fg,
    center = false,
  ) {
    c.save();
    c.textAlign = center ? "center" : "left";
    let rows: string[] = [],
      size = max,
      leading = face === "Georgia" ? 1.06 : 1;
    const setFont = () => {
      c.font =
        (p.route === 2 ? "800 " : "400 ") +
        size +
        "px " +
        face +
        ", sans-serif";
      c.letterSpacing = -size * (p.route === 2 ? 0.06 : 0.041) + "px";
    };
    for (; size > 8; size *= 0.966) {
      setFont();
      rows = [""];
      for (const word of title.trim().split(/\s+/)) {
        const j = rows.length - 1,
          add = (rows[j] + " " + word).trim();
        if (rows[j] && c.measureText(add).width > b) rows.push(word);
        else rows[j] = add;
      }
      if (
        size * leading * rows.length <= d &&
        rows.every((v) => c.measureText(v).width <= b)
      )
        break;
    }
    for (let j = rows.length - 1; j > 0; j--) {
      const prev = rows[j - 1].split(" "),
        combined = prev.at(-1) + " " + rows[j];
      if (
        prev.length > 1 &&
        c.measureText(rows[j]).width < b * 0.36 &&
        c.measureText(combined).width < b * 0.85
      ) {
        rows[j] = combined;
        rows[j - 1] = prev.slice(0, -1).join(" ");
      }
    }
    size = Math.min(
      size * (p.scale || 1),
      d / (leading * rows.length),
      (size * b) / Math.max(1, ...rows.map((v) => c.measureText(v).width)),
    );
    setFont();
    rows.forEach((v, j) => {
      c.globalAlpha = entrance;
      c.fillStyle = color;
      const Y =
        y +
        d / 2 +
        (j - (rows.length - 1) / 2) * size * leading +
        (h * (p.offset || 0)) / 100;
      c.fillText(
        v,
        x + (center ? b / 2 : 0),
        Y + (1 - entrance) * s * 0.035,
        b,
      );
    });
    c.restore();
  }
  function signature() {
    if (m.logo) {
      const scale = Math.min(
        (s * 0.065) / m.logo.height,
        (w * 0.245) / m.logo.width,
      );
      c.drawImage(
        m.logo,
        pad,
        s * 0.08 - (scale * m.logo.height) / 2,
        scale * m.logo.width,
        scale * m.logo.height,
      );
    } else label(p.brand, pad, s * 0.08, w * 0.59, s * 0.047, fg);
    const pitch = s * 0.035;
    for (let j = 0; j < 3; j++)
      rect(
        w - pad - (3 - j) * pitch,
        s * 0.074,
        pitch * 0.68,
        s * 0.012,
        j === i ? ink : mix(bg, fg, 0.26),
      );
  }
  function detail(X: number, Y: number, W: number, H: number, zoom: number) {
    c.save();
    c.translate(X + W * 0.5, Y + H * 0.5 + (1 - entrance) * s * 0.07);
    c.beginPath();
    c.roundRect(-W / 2, -H / 2, W, H, s * 0.025);
    c.clip();
    rect(-W / 2, -H / 2, W, H, soft);
    if (shot) {
      const z = p.mode === 0 ? 1 : zoom + (t >= 0 ? 0.07 * phase : 0);
      const scale = Math.min(W / shot.width, H / shot.height) * z;
      const B = shot.width * scale,
        D = shot.height * scale;
      const x = -B / 2 + (B - W) * (0.17 * Math.sin(angle)),
        y = -D / 2 + (D - H) * 0.17;
      c.shadowColor = "#0003";
      c.shadowBlur = s * 0.025;
      c.shadowOffsetY = s * 0.012;
      rect(x, y, B, D, bg, s * 0.014);
      c.shadowColor = "transparent";
      c.clip();
      c.drawImage(shot, x, y, B, D);
    } else {
      const size = Math.min(W, H);
      c.scale(size / 1000, size / 1000);
      // Category-specific print plates. Magnification varies with placement.
      const plate = zoom * (1 + 0.025 * spin);
      c.scale(plate, plate);
      const muted = mix(ink, bg, 0.52);
      const marketing =
        /10x\.ing|marketing|sales|outreach|distribution|campaign/i.test(topic);
      const garden = /plant|garden|grow |seed|soil|watering|horticultur/i.test(
        topic,
      );
      const files = /pitho|logo|asset|file|design/i.test(topic);
      const dev =
        /vite\.dev|frontend|dev server|bundler|compiler|developer tool|SDK\b/i.test(
          topic,
        );
      if (dev && f !== 0) {
        if (f === 1 && i === 1) {
          // A single changed line in an editor.
          rect(-390, -290, 780, 580, bg, 33);
          for (let j = -3; j <= 3; j++) {
            const y = j * 68;
            if (!j) rect(-390, -32, 780, 64, ink);
            const x = -311 + (3 - Math.abs(j)) * 44;
            rule(x, y, x + 103, y, j ? muted : bg, 21);
            rule(x + 155, y, x + 275 + Math.cos(j) * 53, y, j ? fg : bg, 21);
          }
        } else if (f === 1) {
          for (let j = -6; j <= 6; j++) {
            const x = j * 215;
            rule(x - 39, -95, x + 39, 0, j ? muted : ink, 35);
            rule(x + 39, 0, x - 39, 95, j ? muted : ink, 35);
          }
        } else if (f === 2 && i === 1) {
          for (let j = -3; j <= 3; j++) {
            rule(-830, j * 93, -470, j * 93, muted, 13);
            rule(-470, j * 93, -80, 0, muted, 13);
          }
          rule(0, 0, 810, 0, ink, 40);
          rect(-125, -125, 250, 250, bg, 36);
          dot(0, 0, 64, ink);
        } else if (f === 2) {
          c.lineWidth = 44;
          c.strokeStyle = ink;
          c.beginPath();
          c.arc(0, 0, 292, -0.8, 4.2);
          c.stroke();
          rule(-220, -255, -113, -262, ink, 44);
          rule(-113, -262, -131, -154, ink, 44);
          rule(-57, -95, 71, 0, fg, 26);
          rule(71, 0, -57, 95, fg, 26);
        } else if (i === 1) {
          for (let j = -5; j <= 5; j++) {
            const x = j * 155;
            rule(x, -45, x, 45 + Math.abs(j) * 38, j ? muted : ink, 62);
            dot(x, -108, 19, j ? fg : ink);
          }
        } else {
          rect(-351, -259, 702, 518, bg, 39);
          for (let j = 0; j < 3; j++)
            dot(-289 + j * 44, -201, 11, j ? muted : ink);
          rule(-351, -151, 351, -151, muted, 6);
          rule(-126, 2, -190, 61, ink, 31);
          rule(-190, 61, -126, 120, ink, 31);
          rule(126, 2, 190, 61, ink, 31);
          rule(190, 61, 126, 120, ink, 31);
          rule(35, -44, -35, 166, fg, 25);
        }
      } else if (!marketing && f === 1 && i === 1) {
        // A seed, a stack of proofs or a single signal.
        if (garden) {
          rule(0, 320, 0, -30, fg, 18);
          for (const sign of [-1, 1]) {
            c.save();
            c.scale(sign, 1);
            c.beginPath();
            c.moveTo(0, 0);
            c.bezierCurveTo(10, -250, 195, -190, 305, -270);
            c.bezierCurveTo(289, -38, 129, 20, 0, 0);
            c.fillStyle = sign === 1 ? ink : muted;
            c.fill();
            c.restore();
          }
          rule(-350, 310, 350, 310, fg, 12);
        } else {
          for (let k = -2; k <= 2; k++) {
            c.save();
            c.rotate(k * 0.24);
            c.translate(k * 95, -Math.abs(k) * 17);
            rect(
              -136,
              -204,
              272,
              408,
              k === 2 ? ink : mix(bg, fg, 0.32 + k * 0.1),
              14,
            );
            if (files) {
              dot(0, -50, 77, bg);
              rule(-90, 125, 90, 125, bg, 12);
            } else
              for (let j = 0; j < 4; j++)
                rule(
                  -92,
                  -108 + j * 62,
                  65 + (j % 2) * 30,
                  -108 + j * 62,
                  bg,
                  17,
                );
            c.restore();
          }
        }
      } else if (!marketing && f === 1) {
        for (let j = -5; j <= 5; j++) {
          c.save();
          c.translate(j * 284, 0);
          if (garden) {
            c.rotate(0.68);
            c.beginPath();
            c.ellipse(0, 0, 75, 151, 0, 0, tau);
            c.fillStyle = j === 0 ? ink : muted;
            c.fill();
          } else if (files) {
            c.rotate(-0.16);
            rect(-110, -130, 220, 260, j ? muted : ink, 12);
            if (!j) {
              rule(-65, 0, -12, 56, bg, 26);
              rule(-12, 56, 70, -58, bg, 26);
            }
          } else {
            dot(0, 0, 112, j ? muted : ink);
            dot(0, 0, j ? 90 : 36, bg);
          }
          c.restore();
        }
      } else if (!marketing && f === 2) {
        if (i === 1) {
          for (let j = -4; j <= 4; j++) {
            const x = j * 240;
            if (garden) {
              rule(x, 270, x, -45 - 35 * j, fg, 9);
              dot(x, -45 - 35 * j, 60 + j * 10, ink);
            } else {
              rect(x - 106, -140, 212, 280, j === 0 ? ink : muted, 15);
              if (files) {
                rule(x - 75, -75, x, 0, bg, 12);
                rule(x, 0, x + 75, -75, bg, 12);
              } else dot(x, 0, 34 + 14 * Math.cos(j + hash), bg);
            }
          }
        } else {
          for (let j = 0; j < 9; j++) {
            c.rotate(tau / 9);
            dot(0, 181, 96, mix(ink, bg, j * 0.066));
          }
          dot(0, 0, 110, fg);
        }
      } else if (!marketing && f === 3 && !m.shots.length) {
        if (i === 1) {
          for (let j = -3; j <= 3; j++) {
            const x = j * 211;
            rect(x - 83, -209, 166, 418, j === 0 ? ink : muted, 28);
            dot(x, Math.sin(j * 0.78 + phase) * 122, 53, bg);
          }
        } else {
          for (let j = 4; j >= 0; j--) {
            c.save();
            c.translate(0, j * 80 - 160);
            c.transform(0.82, 0.36, -0.82, 0.36, 0, 0);
            rect(-176, -176, 352, 352, mix(ink, bg, j * 0.148), 34);
            if (!j) dot(0, 0, 90, bg);
            c.restore();
          }
        }
      } else if (marketing && f === 1) {
        if (i === 1) {
          // A single channel comes into focus among many.
          for (let j = 0; j < 20; j++) {
            const rotation = (j * tau) / 20;
            const x = 301 * Math.cos(rotation),
              y = 301 * Math.sin(rotation);
            rule(0, 0, x, y, j === 17 ? ink : muted, j === 17 ? 14 : 4);
            dot(x, y, j === 17 ? 59 : 25, j === 17 ? ink : muted);
          }
          dot(0, 0, 123, ink);
          dot(0, 0, 56, alt);
          dot(0, 0, 25 + 8 * spin, ink);
        } else {
          for (let j = -10; j <= 10; j++) {
            c.save();
            c.translate(j * 452 + (phase - 0.5) * 422, 0);
            rule(-142, -212, 89, 0, j === 0 ? fg : ink, 118);
            rule(89, 0, -142, 212, j === 0 ? fg : ink, 118);
            c.restore();
          }
        }
      } else if (marketing && f === 2) {
        if (i === 1) {
          // From a signal to a first letter.
          for (let j = -2; j <= 2; j++) {
            c.save();
            c.translate(j * 458, j === 0 ? -33 : 22);
            c.rotate(j === 0 ? -0.098 : 0.075 * j);
            rect(-197, -131, 394, 262, j === 0 ? ink : muted, 15);
            rule(-170, -94, 0, 35, soft, 13);
            rule(0, 35, 170, -94, soft, 13);
            if (!j) dot(155, -112, 49, fg);
            c.restore();
          }
        } else {
          for (let j = 0; j < 6; j++) {
            c.save();
            c.translate(0, 287 - j * 115);
            rect(-354, -52, 708, 95, j === 5 ? fg : ink, 18);
            dot(271, 0, 17, j === 5 ? opposite(fg) : alt);
            for (let k = 0; k < 8; k++)
              rect(-316 + k * 33, -24, 14, 48, soft, 6);
            c.restore();
          }
        }
      } else if (marketing && f === 3) {
        if (i === 1) {
          for (let j = -3; j <= 3; j++) {
            const x = j * 300;
            rule(x, 180, x + 300, -142, muted, 9);
            dot(x, 180, 51, ink);
            dot(x + 300, -142, 51, ink);
            rule(x, 180, x, -142, muted, 9);
          }
          c.strokeStyle = fg;
          c.lineWidth = 15;
          c.beginPath();
          c.arc(0, -142, 127 + spin * 9, 0, tau);
          c.stroke();
          rule(96, -46, 211, 69, fg, 21);
        } else {
          for (let j = 0; j < 5; j++) {
            c.save();
            c.translate(0, 189 - j * 89);
            c.scale(1, 0.5);
            c.rotate(Math.PI * 0.25);
            rect(-232, -232, 464, 464, mix(bg, ink, 0.3 + j * 0.17), 22);
            c.strokeStyle = bg;
            c.lineWidth = 9;
            c.stroke();
            if (j === 4) {
              rule(-110, 0, -33, 90, alt, 37);
              rule(-33, 90, 98, -118, alt, 37);
            }
            c.restore();
          }
        }
      } else if (marketing) {
        if (i === 1) {
          // A demand signal travels from a source to a single selected contact.
          for (let row = -7; row <= 7; row++)
            for (let col = -10; col <= 10; col++) {
              const d = Math.hypot(row, col),
                r = 4 + 6 * (1 + Math.cos(d * 0.8 - angle));
              dot(col * 87, row * 87, r, muted);
            }
          c.rotate(-0.25 + spin * 0.1);
          for (let j = 0; j < 5; j++) {
            c.strokeStyle = j % 2 ? muted : ink;
            c.lineWidth = 7 + j * 3;
            c.beginPath();
            c.arc(-207, 0, 85 + j * 93, -0.62, 0.62);
            c.stroke();
          }
          dot(-207, 0, 58, ink);
          dot(-207, 0, 22, alt);
          dot(330, 0, 65, ink);
          rule(302, 0, 323, 21, alt, 10);
          rule(323, 21, 358, -18, alt, 10);
        } else {
          // Four distribution paths align in a single outbound arrow.
          for (let j = 0; j < 4; j++) {
            const y = (j - 1.5) * 179;
            c.beginPath();
            c.moveTo(-750, y);
            c.bezierCurveTo(-230, y, -170, y * 0.6, 50, (j - 1.5) * 65);
            c.lineTo(244, (j - 1.5) * 65);
            c.strokeStyle = mix(ink, fg, j * 0.18);
            c.lineWidth = 50;
            c.stroke();
            dot(-290 + spin * 50, y * 0.88, 16, alt);
          }
          c.fillStyle = ink;
          c.beginPath();
          c.moveTo(184, -275);
          c.lineTo(474, 0);
          c.lineTo(184, 275);
          c.fill();
        }
      } else if (
        /plant|garden|grow |seed|soil|watering|horticultur/i.test(topic)
      ) {
        c.rotate(-0.38 + spin * 0.12);
        if (i === 1) {
          // Magnified leaf venation.
          rect(-880, -850, 1760, 1700, ink);
          for (let j = -10; j <= 10; j++)
            for (const dir of [-1, 1]) {
              const y = j * 125;
              c.beginPath();
              c.moveTo(0, y);
              c.quadraticCurveTo(dir * 412, y - 15, dir * 770, y - 770);
              c.lineWidth = 11;
              c.strokeStyle = soft;
              c.stroke();
            }
          rule(0, -835, 0, 835, soft, 32);
        } else {
          for (let j = 0; j < 8; j++) {
            const y = 520 - j * 100;
            c.beginPath();
            c.moveTo(-780, y);
            c.quadraticCurveTo(-100, y - 280 + j * 15, 770, y + 25);
            c.strokeStyle = mix(bg, ink, 0.35 + j * 0.09);
            c.lineWidth = 94;
            c.stroke();
          }
          dot(260, -206, 124, fg);
        }
      } else if (
        /payment|stripe|invoice|budget|checkout|billing|accounting|money|finance/i.test(
          topic,
        )
      ) {
        c.rotate(i === 1 ? -0.22 : 0.26);
        for (let j = -4; j <= 4; j++) {
          c.save();
          c.translate(j * 200, 0);
          c.rotate(0.17 * spin + j * 0.26);
          rect(
            -144,
            -232,
            288,
            464,
            j === 0 ? ink : mix(ink, bg, 0.4 + Math.abs(j) * 0.1),
            22,
          );
          rect(-112, -185, 224, 45, alt, 5);
          rect(-112, 165, 104, 17, alt, 3);
          if (j === 0 && i === 2) {
            rule(-66, 2, -14, 54, alt, 19);
            rule(-14, 54, 83, -52, alt, 19);
          }
          c.restore();
        }
      } else if (
        /calend|scheduling|meeting|booking|appointment|reservation/i.test(topic)
      ) {
        for (let j = -15; j <= 15; j++) {
          const x = j * 92;
          rect(x - 37, -440, 74, 880, muted, 28);
          rect(
            x - 37,
            -440,
            74,
            190 + (1 + Math.cos(j * 0.8 + angle)) * 92,
            ink,
            28,
          );
          rect(
            x - 37,
            440 - (240 + Math.sin(j * 0.72) * 92),
            74,
            240 + Math.sin(j * 0.72) * 92,
            ink,
            28,
          );
        }
        rect(-202, -76, 404, 152, fg, 76);
        label(i === 1 ? "↔" : "✓", 0, 0, 300, 108, opposite(fg), true);
      } else if (
        /vite|frontend|code|developer|linear|project management|issue track|debug|release|software|server/i.test(
          topic,
        )
      ) {
        c.rotate(-0.25 + spin * 0.07);
        for (let j = -4; j <= 4; j++) {
          const y = j * 97;
          for (let l = -6; l <= 6; l++) {
            const x = l * 191 + ((hash + j * 99) % 133);
            rect(x, y - 34, 136, 68, j === 0 ? ink : muted, 12);
          }
        }
        rect(-128, -190, 256, 380, fg, 25);
        label(i === 1 ? "</>" : "↗", 0, 0, 216, 151, opposite(fg), true);
      } else if (
        /food|dinner|baker|kitchen|coffee|cafe|menu|grocery|cook/i.test(topic)
      ) {
        c.rotate(0.3 + spin * 0.1);
        for (let j = -12; j <= 12; j++) {
          rect(-1200, j * 111, 2400, 54, muted);
          rect(j * 111, -1200, 54, 2400, muted);
        }
        dot(0, 0, 410, bg);
        dot(0, 0, 322, ink);
        for (let j = 0; j < 8; j++) {
          c.rotate(tau / 8);
          if (j === 0 && i === 2) continue;
          c.beginPath();
          c.moveTo(0, -21);
          c.arc(0, 0, 267, -1.92, -1.22);
          c.fillStyle = alt;
          c.fill();
        }
      } else if (
        /teach|student|learning|course|classroom|lesson|tutor|education|books|brand|file|designer|photograph|pitho/i.test(
          topic,
        )
      ) {
        for (let j = 0; j < 12; j++) {
          c.save();
          c.rotate((j - 6) * (0.09 + spin * 0.02));
          c.translate((j - 6) * 74, 0);
          rect(-184, -242, 368, 484, mix(bg, ink, 0.23 + j * 0.07), 8);
          c.lineWidth = 4;
          c.strokeStyle = bg;
          c.stroke();
          for (let line = 0; line < 5; line++)
            rect(-139, -163 + line * 35, 264 - (line % 2) * 72, 14, alt);
          c.restore();
        }
      } else {
        // Frequency bands for audio, routines and a seeded moiré for unknown subjects.
        const organic =
          /beauty|skincare|cosmetic|serum|skin care|wellness|therapy|meditation/i.test(
            topic,
          );
        const rhythm =
          /workout|fitness|exercise|gym|runner|music|voice|sound|recording/i.test(
            topic,
          );
        for (let j = -80; j <= 80; j++) {
          const x = j * 21;
          if (rhythm) {
            const size = 60 + 315 * Math.cos(angle + j * 0.24) ** 2;
            rule(x, -size, x, size, j % 7 ? ink : fg, 13);
          } else {
            const swing = Math.sin((j + (hash % 20)) * 0.074 + angle);
            c.beginPath();
            c.moveTo(x, -650);
            c.bezierCurveTo(
              x + 370 * swing,
              -270,
              x - 510 * swing,
              180,
              x,
              650,
            );
            c.strokeStyle = organic
              ? mix(ink, bg, 0.35 + 0.35 * swing)
              : j % 6
                ? ink
                : fg;
            c.lineWidth = organic ? 19 : 6;
            c.stroke();
          }
        }
      }
    }
    c.restore();
  }
  function action(y: number, width: number, center = false) {
    const host = p.url?.replace(/^https?:\/\//i, "").split("/")[0];
    const value = host || p.next || p.brand;
    label(value, center ? w / 2 : pad, y, width, s * 0.037, fg, center);
  }
  rect(0, 0, w, h, bg);
  signature();
  const B = w - 2 * pad;
  if (f === 0) {
    if (i === 1) {
      heading(pad, h * 0.122, B, h * 0.233, w * 0.104);
      detail(pad, h * 0.407, B, h * 0.536, 1.31);
    } else {
      c.save();
      c.beginPath();
      c.arc(w * 0.5, h * 0.332, w * 0.273, 0, tau);
      c.clip();
      detail(w * 0.2, h * 0.098, w * 0.6, h * 0.468, shot ? 1.54 : 1.04);
      c.restore();
      heading(pad, h * 0.597, B, h * 0.243, w * 0.112, fg, true);
      action(h * 0.923, B, true);
    }
  } else if (f === 1) {
    if (i === 1) {
      const x = 0.468 * w;
      heading(pad, h * 0.205, w * 0.355, h * 0.63, s * 0.117);
      detail(x, h * 0.194, w - x - pad, h * 0.72, 1.15);
      for (const X of [x, w - pad])
        for (const Y of [h * 0.194, h * 0.914]) {
          rule(X - s * 0.014, Y, X + s * 0.014, Y, fg, 2);
          rule(X, Y - s * 0.014, X, Y + s * 0.014, fg, 2);
        }
    } else {
      heading(pad, h * 0.18, B, h * 0.36, s * 0.148, fg, true);
      detail(-w * 0.03, h * 0.594, w * 1.06, h * 0.28, shot ? 2.45 : 1.21);
      action(h * 0.944, B, true);
    }
  } else if (f === 2) {
    if (i === 1) {
      detail(pad, h * 0.158, B, h * 0.428, 1.21);
      rule(pad, h * 0.636, w - pad, h * 0.636, ink, 3);
      heading(pad, h * 0.662, B, h * 0.256, s * 0.095);
    } else {
      heading(pad, h * 0.157, B, h * 0.312, s * 0.114);
      detail(pad, h * 0.54, w * 0.535, h * 0.383, 1.06);
      const x = w * 0.641;
      if (p.metric) label(p.metric, x, h * 0.682, w * 0.302, s * 0.069, ink);
      else {
        rule(x, h * 0.673, x + s * 0.16, h * 0.673, ink, 7);
        rule(x + s * 0.11, h * 0.626, x + s * 0.16, h * 0.673, ink, 7);
        rule(x + s * 0.11, h * 0.72, x + s * 0.16, h * 0.673, ink, 7);
      }
      label(p.next || p.brand, x, h * 0.832, w * 0.3, s * 0.043, fg);
    }
  } else if (i === 1) {
    heading(pad, h * 0.162, B, h * 0.196, s * 0.103, fg, true);
    detail(w * 0.104, h * 0.412, w * 0.792, h * 0.613, shot ? 1.08 : 1.37);
  } else {
    detail(pad, h * 0.171, w * 0.418, h * 0.739, shot ? 1 : 1.23);
    heading(w * 0.524, h * 0.215, w * 0.42, h * 0.46, s * 0.123);
    const value = p.next || p.brand;
    rect(w * 0.524, h * 0.756, w * 0.335, h * 0.117, ink, h * 0.059);
    label(value, w * 0.691, h * 0.814, w * 0.278, h * 0.046, alt, true);
  }
  c.restore();
}
