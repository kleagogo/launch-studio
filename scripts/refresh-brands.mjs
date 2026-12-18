// Public metadata only. No logo binaries, tokens or user addresses are sent.
import fs from "node:fs/promises";
const get = async (url, path) => {
  if (process.argv[2])
    return JSON.parse(await fs.readFile(process.argv[2] + "/" + path, "utf8"));
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Error(r.statusText);
  return r.json();
};
const logos = await get("https://api.svgl.app", "api.svgl.app");
const colors = await get(
  "https://raw.githubusercontent.com/simple-icons/simple-icons/develop/data/simple-icons.json",
  "simple-icons.json",
);
const rows = {};
const conflicts = new Set();
for (const v of logos) {
  let u;
  try {
    u = new URL(v.url);
  } catch {
    continue;
  }
  if (u.pathname !== "/" || !u.hostname.includes(".")) continue;
  const host = u.hostname.replace(/^www\./, "");
  if (rows[host]) conflicts.add(host);
  const hex = colors.find(
    (c) => c.title.toLowerCase() === v.title.toLowerCase(),
  )?.hex;
  rows[host] = {
    name: v.title,
    color: hex && /^[a-f0-9]{6}$/i.test(hex) ? "#" + hex : undefined,
  };
}
for (const host of conflicts) delete rows[host];
if (rows["vitejs.dev"]) rows["vite.dev"] = rows["vitejs.dev"];
if (rows["notion.so"]) rows["notion.com"] = rows["notion.so"];
console.log(
  Object.keys(rows).length,
  Object.values(rows).filter((x) => x.color).length,
);
await fs.writeFile(
  "src/projects/brand-cues.json",
  JSON.stringify(rows, null, 2) + "\n",
);
