import sharp from "sharp";
import satori from "satori";
import fs from "node:fs";
const root = "public/kit/";
const font = fs.readFileSync(
  "node_modules/@fontsource/onest/files/onest-latin-400-normal.woff",
);
const formats = {
  Instagram: [1080, 1350],
  X: [1600, 900],
  LinkedIn: [1200, 627],
  Gallery: [1270, 760],
};
const list = [
  [
    "logo",
    "Which logo goes to print?",
    "The printer needs the logo today. Your client has three ZIPs. Give them one link to the approved files and the right format.",
  ],
  [
    "colors",
    "Copy the hex. Skip the hunt.",
    "That green from the deck? Open Colors & Gradients and click the swatch to copy its value. Save this for your next handoff.",
  ],
  [
    "typography",
    "Which font goes where?",
    "A typeface name only tells half the story. Show your client what goes in headings and what goes in body copy, side by side.",
  ],
  [
    "logo",
    "Send the link. Skip the directions.",
    "“Where’s the logo?” Send the section itself. This link opens directly on the files.",
  ],
  [
    "colors",
    "What’s the exact green?",
    "It’s #8CFF2E. Next time, click the swatch to copy it straight from the hub.",
  ],
  [
    "guidelines",
    "Show the rule beside the work.",
    "How much space does the wordmark need? Put the answer where your client can find it.",
  ],
  [
    "logo",
    "The handoff outlasts the pitch.",
    "The presentation ends on Friday. The first request for a logo arrives on Monday. We built Pitho so agencies can send a client straight to the approved files. What do clients ask you to resend most?",
  ],
  [
    "typography",
    "Give the next designer context.",
    "A contractor joining halfway through a project needs more than a folder of fonts. In our own hub, Onest carries headlines and Inter handles body copy. Here is how we document that decision.",
  ],
  [
    "guidelines",
    "Make the next review easier.",
    "If the same logo spacing issue comes up every review, put the rule in the handoff. Our demo shows the dos and don’ts alongside the brand assets. Which rule would you add first?",
  ],
  ["logo", "One brand hub per client.", "Open the approved logo files."],
  [
    "colors",
    "Click a swatch to copy its value.",
    "Color values and usage notes.",
  ],
  ["typography", "See which typeface goes where.", "Headline and body styles."],
  [
    "guidelines",
    "Keep usage rules within reach.",
    "Guidelines for the next handoff.",
  ],
  [
    "brand-voice",
    "Share how the brand sounds.",
    "Writing guidance in the hub.",
  ],
];
const posts = [];
for (const [n, [section, title, caption]] of list.entries()) {
  const channel = Object.keys(formats)[Math.min(3, Math.floor(n / 3))];
  const [w, h] = formats[channel],
    portrait = w < h,
    margin = Math.round(w * 0.053),
    top = Math.round(h * (portrait ? 0.38 : 0.34));
  const file = channel + "-" + (n < 9 ? (n % 3) + 1 : n - 8) + ".png";
  const frame = await sharp("launch/demo/" + section + ".png")
    .extract({
      left: portrait ? 265 : 0,
      top: portrait ? 74 : 0,
      width: portrait ? 1020 : 1300,
      height: portrait ? 806 : 900,
    })
    .resize(w - margin * 2)
    .png()
    .toBuffer();
  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          display: "flex",
          color: "#f9fafb",
          fontSize: portrait
            ? 98
            : Math.round(w * Math.min(0.056, 1.64 / title.length)),
          lineHeight: 1.04,
          letterSpacing: "-0.045em",
          width: w - margin * 2,
        },
        children: title,
      },
    },
    {
      width: w - margin * 2,
      height: top,
      fonts: [{ name: "Onest", data: font, weight: 400 }],
    },
  );
  const logo = await sharp("public/launch/brand/pitho-logo-reverse.svg", {
    density: 500,
  })
    .resize(Math.round(w * (portrait ? 0.19 : 0.115)))
    .png()
    .toBuffer();
  const ground = await sharp(
    Buffer.from(
      `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#080c12"/><stop offset="1" stop-color="#1b2638"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w - margin - 10}" cy="${h * 0.083}" r="8" fill="#8cff2e"/></svg>`,
    ),
  )
    .png()
    .toBuffer();
  const body = await sharp(frame)
    .resize({ width: w - margin * 2 })
    .toBuffer();
  const cut = await sharp(body)
    .extract({
      left: 0,
      top: 0,
      width: w - margin * 2,
      height: Math.min((await sharp(body).metadata()).height, h - top),
    })
    .png()
    .toBuffer();
  await sharp(ground)
    .composite([
      { input: logo, left: margin, top: Math.round(h * 0.055) },
      { input: Buffer.from(svg), left: margin, top: Math.round(h * 0.14) },
      { input: cut, left: margin, top },
    ])
    .png()
    .toFile(root + file);
  posts.push({
    channel,
    title,
    caption: caption + "\n\nhttps://app.pitho.io/demo?section=" + section,
    file,
    section,
  });
}
await sharp("launch/pitho-icon.svg", { density: 1200 })
  .resize(240, 240)
  .png()
  .toFile(root + "icon.png");
fs.writeFileSync("src/campaign/kit.json", JSON.stringify(posts, null, 2));
fs.writeFileSync(
  root + "captions.txt",
  posts.map((p) => p.file + "\n" + p.caption).join("\n\n"),
);
const end = await satori(
  {
    type: "div",
    props: {
      style: {
        width: 1280,
        height: 720,
        background: "#080c12",
        color: "white",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        fontSize: 78,
        letterSpacing: "-.04em",
      },
      children: "Try the hub at pitho.io",
    },
  },
  { width: 1280, height: 720, fonts: [{ name: "Onest", data: font }] },
);
await sharp(Buffer.from(end)).png().toFile("launch/end.png");
