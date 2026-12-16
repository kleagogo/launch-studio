import { illustrate } from "../studio/art";
import type { Plan } from "./brief";
export type Media = { logo: string; photo: string };
export type Slide = { url: string; title: string; notes: string[] };
function image(src: string) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}
export async function makeSlides(p: Plan, media: Media): Promise<Slide[]> {
  const branded = p.brand.toLowerCase() === "pitho";
  const [logo, photo, screen, mark] = await Promise.all([
    media.logo
      ? image(media.logo)
      : branded
        ? image("/launch/brand/pitho-logo-reverse.svg")
        : null,
    media.photo
      ? image(media.photo)
      : branded
        ? image("/campaign/eye.jpg")
        : null,
    p.scene === "section" ? image("/campaign/section.png") : null,
    branded ? image("/launch/brand/pitho-mark-reverse.svg") : null,
    document.fonts.load("400 98px Onest"),
    document.fonts.load("400 42px Inter"),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const brightness = (hex: string) =>
    [0.2126, 0.7152, 0.0722].reduce(
      (v, w, i) =>
        v + w * (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2,
      0,
    );
  const level = brightness(p.ground),
    light = level < 0.17,
    ink = light ? "#f8f9fb" : "#090d13";
  const lines = [
    [
      p.scene === "version"
        ? "“Which logo should I use?”"
        : p.scene === "section"
          ? "“Where do I click?”"
          : p.problem || p.hook,
      p.scene === "version"
        ? "It’s a fair question when three files are called “final.”"
        : p.scene === "section"
          ? p.problem
          : p.audience
            ? "For " + p.audience
            : p.brand,
    ],
    [
      p.scene === "version" ? "Choose the one clients get." : p.feature,
      p.scene === "version"
        ? "Need the previous version? Choose “Make current” to bring it back."
        : p.result,
    ],
    [p.hook, p.next + (p.url ? "   " + p.url.replace(/^https?:\/\//, "") : "")],
  ];
  return lines.map(([title, caption], i) => {
    const notes: string[] = [];
    c.save();
    c.fillStyle = p.ground;
    c.fillRect(0, 0, 1080, 1350);
    c.fillStyle = ink;
    c.font = "400 48px Onest";
    if (logo) {
      const ratio = Math.min(245 / logo.width, 80 / logo.height);
      if (branded && !media.logo && !light) c.filter = "invert(1)";
      c.drawImage(logo, 76, 67, logo.width * ratio, logo.height * ratio);
      c.filter = "none";
    } else c.fillText(p.brand || "Working idea", 76, 114, 590);
    c.font = "400 29px Inter";
    c.textAlign = "right";
    c.fillText(
      (p.kind === "idea" ? "CONCEPT    " : "") + "0" + (i + 1) + " / 03",
      1004,
      110,
    );
    c.textAlign = "left";
    function fit(
      value: string,
      top: number,
      height: number,
      start: number,
      headline: boolean,
    ) {
      let size = start,
        rows: string[] = [];
      for (; size >= 14; size -= 2) {
        c.font = "400 " + size + "px " + (headline ? "Onest" : "Inter");
        c.letterSpacing = headline ? -size * 0.04 + "px" : "0px";
        rows = [""];
        for (const word of value.trim().split(/\s+/)) {
          const idx = rows.length - 1,
            trial = (rows[idx] + " " + word).trim();
          if (c.measureText(trial).width <= 920) rows[idx] = trial;
          else if (c.measureText(word).width <= 920) rows.push(word);
          else
            for (const ch of word) {
              const n = rows.length - 1;
              if (c.measureText(rows[n] + ch).width > 920) rows.push(ch);
              else rows[n] += ch;
            }
        }
        if (rows.length * size * (headline ? 1.03 : 1.28) <= height) break;
      }
      if (size < (headline ? 62 : 32))
        notes.push(
          "Shorten the " +
            (headline ? "headline" : "caption") +
            " for phone screens.",
        );
      c.fillStyle = ink;
      rows.forEach((s, j) =>
        c.fillText(
          s,
          78,
          top + size * (0.84 + j * (headline ? 1.03 : 1.28)),
          925,
        ),
      );
      c.letterSpacing = "0px";
    }
    fit(title, 206, 310, 114, true);
    if ((!i && photo) || (i === 1 && screen)) {
      const img = (i === 1 ? screen : photo)!;
      const w = i ? 930 : 1080,
        h = i ? 460 : 560,
        x = (1080 - w) / 2,
        y = i ? 578 : 532;
      const scale = Math.max(w / img.width, h / img.height);
      c.save();
      c.beginPath();
      c.roundRect(x, y, w, h, i ? 22 : 0);
      c.clip();
      c.drawImage(
        img,
        540 - (img.width * scale) / 2,
        y + (h - img.height * scale) / 2,
        img.width * scale,
        img.height * scale,
      );
      if (!i) {
        const g = c.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, p.ground);
        g.addColorStop(0.21, "transparent");
        g.addColorStop(0.74, "transparent");
        g.addColorStop(1, p.ground);
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
      }
      c.restore();
    } else if (i === 1 && p.scene === "version") {
      for (let j = 0; j < 3; j++) {
        c.save();
        c.translate(80 + j * 42, 556 + j * 161);
        c.globalAlpha = 1 - j * 0.25;
        c.fillStyle = light ? "#ffffff14" : "#00000012";
        c.beginPath();
        c.roundRect(0, 0, 920 - 84 * j, 141, 25);
        c.fill();
        c.font = "400 44px Inter";
        c.fillStyle = ink;
        c.fillText("App icon", 52, 86);
        c.font = "400 34px Inter";
        c.textAlign = "right";
        c.fillText(!j ? "V3    Current" : "V" + (3 - j), 865 - 84 * j, 82);
        if (!j) {
          c.fillStyle = p.accent;
          c.beginPath();
          c.arc(626, 70, 10, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
    } else if (!branded) {
      // Keep Pitho's orbital identity out of other brands. Choose a motif from the job.
      const content = [p.feature, p.problem, p.result].join(" ");
      c.save();
      c.translate(540, 804);
      if (/invoice|payment|reminder/i.test(content)) {
        c.rotate([-0.085, 0.05, -0.055][i]);
        c.shadowBlur = 32;
        c.shadowOffsetY = 18;
        c.shadowColor = "#0003";
        c.fillStyle = ink;
        c.beginPath();
        c.roundRect(-370, -218, 740, 436, 22);
        c.fill();
        c.shadowColor = "transparent";
        c.fillStyle = p.ground;
        c.font = "400 41px Onest";
        c.fillText(["Invoice", "Draft reminder", "Follow-up"][i], -316, -138);
        c.fillStyle = p.accent;
        c.beginPath();
        c.arc(296, -150, 22, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = p.ground;
        if (i === 1) {
          c.font = "400 34px Inter";
          [
            "Hi, just checking in on the invoice",
            "I sent last month. Could you let me",
            "know when to expect payment?",
          ].forEach((s, j) => c.fillText(s, -316, -25 + j * 56, 638));
        } else if (!i) {
          for (let j = 0; j < 4; j++) {
            c.globalAlpha = 0.22;
            c.fillRect(-316, -61 + 54 * j, 260 + (j % 2) * 130, 18);
            c.fillRect(162, -61 + j * 54, 134, 18);
          }
          c.globalAlpha = 1;
          c.rotate(-0.16);
          c.strokeStyle = p.accent;
          c.lineWidth = 7;
          c.strokeRect(-182, -58, 364, 118);
          c.font = "600 60px Inter";
          c.textAlign = "center";
          c.fillText("OVERDUE", 0, 22);
        } else {
          c.lineWidth = 9;
          c.strokeStyle = p.ground;
          c.strokeRect(-152, -79, 304, 230);
          c.beginPath();
          c.moveTo(-152, -79);
          c.lineTo(0, 39);
          c.lineTo(152, -79);
          c.stroke();
          c.fillStyle = p.accent;
          c.beginPath();
          c.arc(155, 113, 65, 0, 2 * Math.PI);
          c.fill();
          c.strokeStyle = p.ground;
          c.beginPath();
          c.moveTo(132, 113);
          c.lineTo(150, 133);
          c.lineTo(185, 90);
          c.stroke();
        }
      } else {
        const creative = /brand|creative|design|artwork|photo|portfolio/i.test(
          content,
        );
        const structured =
          /task|plan|calendar|schedule|organize|track|report|data/i.test(
            content,
          );
        const dir = (
          structured ? [3, 20, 24] : creative ? [14, 6, 35] : [7, 23, 45]
        )[i];
        c.scale(0.55, 0.55);
        illustrate(
          c,
          dir,
          p.brand || "Idea",
          new Image(),
          p.accent,
          light ? "#7b8490" : "#afb2b4",
          ink,
          p.ground,
        );
      }
      c.restore();
    } else {
      c.save();
      c.translate(540, 804);
      c.rotate(-0.25);
      for (let n = 0; n < 6; n++) {
        c.beginPath();
        c.ellipse(
          0,
          0,
          210 + n * 98,
          128 + n * (i === 0 ? 36 : 20),
          i === 1 ? n * 0.21 : 0,
          0,
          Math.PI * 2,
        );
        c.strokeStyle = ink;
        c.globalAlpha = 0.4 - n * 0.058;
        c.lineWidth = 2;
        c.stroke();
      }
      c.globalAlpha = 1;
      c.fillStyle = p.accent;
      c.beginPath();
      c.arc(-308, 0, 15, 0, Math.PI * 2);
      c.fill();
      c.restore();
      if (mark) {
        if (!light) c.filter = "invert(1)";
        c.drawImage(mark, 470, 734, 140, 140);
        c.filter = "none";
      } else {
        c.fillStyle = ink;
        c.font = "400 110px Onest";
        c.textAlign = "center";
        c.fillText((p.brand || "•").slice(0, 1), 540, 846);
        c.textAlign = "left";
      }
    }
    fit(caption, 1142, 150, 42, false);
    if (!title) notes.push("Add a headline.");
    if (branded && p.ground.toLowerCase() !== "#080c12")
      notes.push("Check the background against Pitho Ink.");
    const pixels = c.getImageData(0, 0, 1080, 1350).data;
    let marks = 0;
    for (let j = 0; j < pixels.length; j += 256)
      if (
        Math.abs(pixels[j] - pixels[0]) +
          Math.abs(pixels[j + 1] - pixels[1]) +
          Math.abs(pixels[j + 2] - pixels[2]) >
        100
      )
        marks++;
    if (marks < 500) notes.push("Check visibility against the background.");
    c.restore();
    return { url: canvas.toDataURL(), title, notes };
  });
}
