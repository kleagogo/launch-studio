import { test } from "node:test";
import assert from "node:assert/strict";
import { strategize, pitches, territories } from "../src/projects/strategy.ts";
import { infer } from "../src/campaign/brief.ts";
import { webImport } from "./web-import.mjs";
import { extractSite } from "../src/campaign/source.server.ts";
test("visible offer and homepage palette override stale metadata", () => {
  const site = extractSite(
    '<title>10X.ing | Growth</title><meta name="description" content="workspace"><style>:root{--accent:#a64826}</style><main><h1>10X your distribution with<br>a marketing co-founder</h1><p>I will personally build AI marketing systems for your business, on your own infrastructure, and become your marketing co-founder.</p></main>',
  );
  assert.match(site.description, /infrastructure/);
  assert.ok(site.colors.includes("#a64826"));
  const p = strategize({
    ...infer("", "product", { site }, "https://10x.ing/"),
    notes: "",
  });
  assert.match(p.audience, /Founders/);
  assert.equal(new Set(pitches(p)).size, 10);
  assert.ok(!pitches(p).join("").includes("Pitho"));
});
test("unbranded idea produces candidate identity and distinct directions", () => {
  const p = strategize({
    ...infer(
      "An app for gardeners to track when to water their plants.",
      "idea",
    ),
    brand: "",
    screens: [],
    notes: "",
  });
  assert.equal(p.brand, "Sprig");
  assert.equal(new Set(territories(p).map((v) => v.ground)).size, 3);
  assert.equal(new Set(pitches(p)).size, 10);
});
test("browser reader rejects query parameters, skips navigation and separates headings", async (t) => {
  global.window = {};
  t.after(() => delete global.window);
  const read = async (site) =>
    (
      await webImport(null, { body: JSON.stringify({ site, reader: true }) })
    ).json();
  const mock = t.mock.method(
    global,
    "fetch",
    async () =>
      new Response(
        "Title: Linear – Software\nMarkdown Content:\n# Where teams build,and review software\n\nWorkspace Home Automations Initiatives Projects More\n\nPlan your work and manage engineering issues in one place.",
      ),
  );
  assert.equal((await read("test.com/?token=test")).site, null);
  assert.equal(mock.mock.callCount(), 0);
  const source = await read("linear.app");
  assert.match(source.site.description, /Plan your work/);
  assert.match(source.site.copy[0], /build, and/);
  mock.mock.mockImplementation(
    async () =>
      new Response(
        "Title: Stripe\nMarkdown Content:\n# _Financial infrastructure to grow your revenue._ Accept payments, handle business banking,1 and implement custom revenue models.",
      ),
  );
  const stripe = await read("stripe.com");
  assert.equal(
    stripe.site.copy[0],
    "Financial infrastructure to grow your revenue.",
  );
  assert.match(stripe.site.description, /banking, and/);
});

test("every CLIP shortlist resolves to distinct local studies", async () => {
  const { readFileSync } = await import("node:fs");
  const read = (path) =>
    JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
  const ids = new Set(read("../public/studies.json").map((v) => v.id));
  const index = read("../src/projects/visual-index.json");
  assert.equal(ids.size, 1000);
  assert.equal(Object.keys(index).length, 24);
  for (const rows of Object.values(index)) {
    assert.equal(new Set(rows).size, 75);
    assert.ok(rows.every((id) => ids.has(id)));
  }
});
