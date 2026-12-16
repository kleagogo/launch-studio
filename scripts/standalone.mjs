// Bundle a self-contained HTML edition after npm run build. No credentials or live imports.
import { build } from "vite";
import {
  readFileSync as read,
  writeFileSync,
  readdirSync,
  mkdirSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
const out = resolve(process.argv[2] || "artifacts/Launch-Studio.html");
const folder = ".vercel/output/static/assets";
const cssFile = readdirSync(folder).find((name) =>
  /^styles-.*\.css$/.test(name),
);
const encode = (path, mime) =>
  "data:" + mime + ";base64," + read("public/" + path).toString("base64");
const css = read(folder + "/" + cssFile, "utf8").replace(
  /url\(\/?(campaign\/[a-z]+\.woff2)\)/g,
  (_, p) => "url(" + encode(p, "font/woff2") + ")",
);
const works = JSON.parse(read("public/studies.json", "utf8"));
const art = Object.fromEntries(
  works.map((r) => [r.id, encode("studies/" + r.id + ".webp", "image/webp")]),
);
for (const name of ["pitho-logo", "pitho-logo-reverse", "pitho-mark-reverse"])
  art[name] = encode("launch/brand/" + name + ".svg", "image/svg+xml");
art.eye = encode("campaign/eye.jpg", "image/jpeg");
art.section = encode("campaign/section.png", "image/png");
const result = await build({
  configFile: false,
  publicDir: false,
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [
    {
      name: "offline-entry",
      enforce: "pre",
      transform(src, id) {
        if (id.endsWith("/src/routes/index.tsx")) {
          src = src
            .replace(
              /import .*createFileRoute.*\n|export const Route = .*\n/g,
              "",
            )
            .replace(
              /<a href="\/pitho">[\s\S]*?<\/a>/,
              "<span>Offline edition</span>",
            )
            .replace(
              'fetch("/studies.json")',
              "Promise.resolve({json:()=>window.works})",
            )
            .replace(
              /"\/studies\/" \+ ([a-z.]+) \+ ".webp"/g,
              "window.art[$1]",
            );
          return (
            src +
            '\nimport {createRoot} from "react-dom/client";createRoot(document.getElementById("root")).render(<Studio/>);'
          );
        }
        if (id.endsWith("/studio/engine.ts"))
          return src
            .replace('"/studies/" + ref.id + ".webp"', "window.art[ref.id]")
            .replace(
              /logo.src =[\s\S]*?";/,
              'logo.src=window.art[light(directions[d].bg)<0.25?"pitho-logo-reverse":"pitho-logo"];',
            );
        if (id.endsWith("/campaign/post.ts"))
          return src.replace(
            /image\("\/(?:launch\/brand|campaign)\/([a-z-]+)\.(?:png|svg|jpg)"\)/g,
            'image(window.art["$1"])',
          );
        if (id.endsWith("/campaign/Campaign.tsx"))
          return src
            .replace(
              'await fetch("/api/brief",',
              'await window.offlineScan("/api/brief",',
            )
            .replace(
              "Use a public URL, a repository, or your own notes.",
              "Offline edition. Use saved Pitho sources or paste your notes.",
            );
      },
    },
  ],
  build: {
    write: false,
    lib: { entry: "src/routes/index.tsx", formats: ["iife"], name: "Studio" },
    minify: true,
  },
});
const code = (Array.isArray(result) ? result[0] : result).output.find(
  (v) => v.type === "chunk",
).code;
if (
  code.includes("/studies/") ||
  code.includes("/campaign/eye.jpg") ||
  !code.includes("offlineScan")
)
  throw Error("Asset inlining failed");
const offlineScan = async (_, options) => {
  const { site, repo } = JSON.parse(options.body);
  if (
    (site && !/^(?:https:\/\/)?(?:www\.)?pitho\.io\/?$/i.test(site)) ||
    (repo &&
      !/^(?:https:\/\/github\.com\/)?kleagogo\/brandportal\/?$/i.test(repo))
  )
    throw Error("Offline");
  return { ok: true, json: async () => window.snapshot };
};
const script =
  "window.snapshot=" +
  read("src/campaign/pitho.json", "utf8") +
  ";window.works=" +
  JSON.stringify(works) +
  ";window.art=" +
  JSON.stringify(art) +
  ";window.offlineScan=" +
  offlineScan.toString() +
  ";" +
  code;
mkdirSync(dirname(out), { recursive: true });
const html =
  '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="connect-src \'none\'; img-src data: blob:; font-src data:"><title>Launch Studio</title><style>' +
  css +
  '</style><div id="root"></div><script>' +
  script.replaceAll("</script", "<\\/script") +
  "</script>";
writeFileSync(out, html);
