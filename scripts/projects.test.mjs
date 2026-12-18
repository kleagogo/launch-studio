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
test("an idea, a developer launch and a payment release generate distinct campaigns", async () => {
  const { directions, caption } = await import("../src/projects/concepts.ts");
  const campaigns = [
    "Plant care for gardeners",
    "A frontend build tool",
    "Accept payments at checkout",
  ].map((feature, i) => {
    const p = {
      ...infer(feature, i ? "product" : "idea"),
      brand: i ? "Product " + i : "",
      feature,
      stage: i ? "company" : "solo",
      goal: i ? "Announce a feature" : "Test demand",
      notes: "",
      screens: [],
      logo: "",
    };
    const options = directions(p, 0);
    assert.equal(new Set(options.map((v) => v.hook)).size, 3);
    for (const v of options) {
      assert.ok(v.brand);
      assert.equal(v.headlines.length, 3);
      assert.ok(v.headlines.every(Boolean));
      for (let f = 0; f < 4; f++)
        for (let j = 0; j < 3; j++)
          assert.doesNotMatch(caption(v, j, f), /Pitho|undefined/);
    }
    return options[0].hook;
  });
  assert.equal(new Set(campaigns).size, 3);
});
test("brand studies are product-aware and preserve the user's pins", async () => {
  const { sources, suggest, applyReference } =
    await import("../src/projects/sources.ts");
  const p = {
    brand: "Example",
    feature: "Booking calendar for a small team",
    ground: "#102030",
    accent: "#456789",
    typeface: "Georgia",
    logo: "my-mark",
    screens: ["my-shot"],
    hook: "Existing promise",
  };
  assert.equal(suggest(p).id, "frame");
  assert.equal(
    suggest({ ...p, feature: "Marketing campaigns and distribution" }).id,
    "spot",
  );
  assert.equal(suggest({ ...p, feature: "Plant care" }).id, "label");
  for (const study of sources) {
    const result = applyReference(p, study, {
      ground: true,
      accent: true,
      typeface: true,
    });
    for (const k of Object.keys(p)) assert.deepEqual(result[k], p[k]);
    assert.equal(result.reference, study.id);
    assert.equal(applyReference(p, study, {}).accent, study.accent);
  }
});
test("brand catalog lists only unique public HTTPS links", async () => {
  const { readFileSync } = await import("node:fs");
  const a = JSON.parse(
    readFileSync(
      new URL("../src/projects/library.json", import.meta.url),
      "utf8",
    ),
  );
  assert.equal(new Set(a.map((row) => row.library)).size, 9);
  assert.equal(new Set(a.map((row) => row.url)).size, a.length);
  assert.ok(
    a.every((row) => row.name.trim() && row.url.startsWith("https://")),
  );
});

import { research, parseFeed } from "../src/projects/research.ts";
test("library listings accept public entries only and handle thumbnail links", () => {
  const base = "https://www.rebrand.gallery/rebrand/";
  const list = parseFeed(
    0,
    `[Open in new tab](${base}test-2026)[![Image](https://example.com/image.jpg)Test](${base}test-2026?x=1)
[wrong](https://evil.example/rebrand/other)
[credentials](https://admin@www.rebrand.gallery/rebrand/other)`,
  );
  assert.deepEqual(list, [
    { library: "Rebrand", name: "Test", url: base + "test-2026" },
  ]);
});
test("research compares varied library sources and follows the brief", () => {
  const find = (feature) =>
    research(
      {
        feature,
        kind: "idea",
        screens: [],
        brand: "",
        goal: "Test demand",
        audience: "",
      },
      { list: [], checked: [] },
    );
  const garden = find("Plant care reminders"),
    dev = find("Frontend developer tools");
  assert.equal(garden.shortlist.length, 40);
  const links = (r) => r.routes.flatMap((v) => v.references.map((q) => q.url));
  assert.equal(new Set(links(garden)).size, 6);
  assert.notDeepEqual(links(garden), links(dev));
  assert.notDeepEqual(
    garden.routes.map((v) => v.story),
    dev.routes.map((v) => v.story),
  );
  for (const route of garden.routes) {
    assert.ok(route.references[0].visual);
    assert.ok(route.reason && route.risk);
    assert.notEqual(route.references[0].library, route.references[1].library);
  }
});
