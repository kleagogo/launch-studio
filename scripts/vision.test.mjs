import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  authorized,
  reserve,
  direct,
} from "../src/projects/creative.server.ts";
import links from "../src/projects/thumbnails.json" with { type: "json" };
test("atomic local trial survives concurrent calls", async () => {
  delete process.env.DATABASE_URL;
  delete process.env.VERCEL;
  process.env.STUDIO_LOCAL_TRIAL = "1";
  const dir = await mkdtemp(join(tmpdir(), "studio-"));
  const calls = await Promise.all(
    Array.from({ length: 30 }, () => reserve(null, dir)),
  );
  assert.equal(calls.filter(Boolean).length, 25);
  assert.equal(await reserve(null, dir), false);
});
test("review and directions use only the vision API and approved sources", async (t) => {
  Object.assign(process.env, {
    DATABASE_URL: "mock",
    LAUNCH_STUDIO_VISION: "1",
    STUDIO_ACCESS_TOKEN: "x".repeat(40),
    OPENAI_API_KEY: "fake",
  });
  assert.equal(authorized(null), false);
  assert.ok(authorized("Bearer " + "x".repeat(40)));
  const bytes = await sharp({
    create: { width: 256, height: 256, channels: 3, background: "red" },
  })
    .jpeg()
    .toBuffer();
  const image = "data:image/jpeg;base64," + bytes.toString("base64");
  const source = Object.keys(links)[0];
  const facts = {
    task: "review",
    image,
    brand: "Example",
    references: [source, "https://example.org"],
  };
  const run = (input, ok = true) =>
    direct(input, async () => (ok ? [{}] : []), new AbortController().signal);
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (url, params) => {
    if (url === links[source])
      return new Response(bytes, { headers: { "content-type": "image/jpeg" } });
    assert.equal(url, "https://api.openai.com/v1/responses");
    const body = JSON.parse(params.body);
    assert.equal(body.store, false);
    assert.equal(
      body.input[0].content.filter((x) => x.type === "input_image").length,
      2,
    );
    calls++;
    const text = JSON.stringify(
      body.text.format.schema.properties.directions
        ? {
            directions: Array(3).fill({
              name: "Title",
              reason: "Fit",
              execution: "Plan",
            }),
          }
        : {
            score: 80,
            critique: "Contrast",
            suggestion: "Increase size",
            brand: 80,
            originality: 80,
            hierarchy: 80,
            value: 80,
            typography: 80,
            composition: 80,
            platform: 80,
            variety: 80,
          },
    );
    return Response.json({
      status: "completed",
      output: [{ type: "message", content: [{ type: "output_text", text }] }],
    });
  });
  assert.equal((await run({ ...facts, revision: "edit" })).status, 400);
  assert.equal((await run(facts, false)).status, 429);
  assert.equal(calls, 0);
  const r = await (await run(facts)).json();
  assert.equal(r.score, 80);
  assert.deepEqual(r.sources, [source]);
  assert.equal(
    (await (await run({ ...facts, task: "directions" })).json()).directions
      .length,
    3,
  );
  assert.equal(calls, 2);
});
test("campaign strategy and paid illustration use separate bounded endpoints", async (t) => {
  Object.assign(process.env, { DATABASE_URL: "mock", OPENAI_API_KEY: "fake" });
  const bytes = await sharp({
    create: { width: 200, height: 200, channels: 3, background: "blue" },
  })
    .jpeg()
    .toBuffer();
  const image = "data:image/jpeg;base64," + bytes.toString("base64");
  const run = (task) =>
    direct(
      { brand: "Test", task, image, notes: "An original photo" },
      async () => [{}],
      new AbortController().signal,
    );
  const trace = [];
  t.mock.method(globalThis, "fetch", async (url, params) => {
    if (url.endsWith("/models"))
      return Response.json({ data: [{ id: "gpt-image-2" }] });
    const body = JSON.parse(params.body);
    trace.push(url);
    if (body.model === "gpt-image-2") {
      assert.equal(body.n, undefined);
      return Response.json({ data: [{ b64_json: bytes.toString("base64") }] });
    }
    const content = {
      positioning: "test",
      audience: "people",
      maturity: "early",
      keep: "proof",
      risks: "none",
    };
    assert.equal(body.text.format.schema.additionalProperties, false);
    return Response.json({
      status: "completed",
      output: [
        {
          type: "message",
          content: [{ type: "output_text", text: JSON.stringify(content) }],
        },
      ],
    });
  });
  assert.equal((await (await run("strategy")).json()).maturity, "early");
  assert.match(
    (await (await run("illustrate")).json()).art,
    /^data:image\/jpeg/,
  );
  assert.deepEqual(trace, [
    "https://api.openai.com/v1/responses",
    "https://api.openai.com/v1/images/generations",
  ]);
});

import { weak, improve, remember, taste } from "../src/projects/feedback.ts";
test("review rejects duplicates, flags weak scores and preserves stronger originals", () => {
  const a = { score: 94, repetitive: false },
    b = { score: 75, repetitive: false },
    c = { score: 95, repetitive: true };
  assert.deepEqual(weak([a, b, a, c], ["a", "b", "a", "c"]), [1, 2, 3]);
  assert.equal(improve(b, a, false), true);
  assert.equal(improve(a, b, false), false);
  assert.equal(improve(b, c, false), false);
});
test("votes can be reversed and prioritize the current brand", () => {
  const idea = { style: "print", typeface: "Georgia", layout: "split" };
  let h = remember([], "one", idea, true);
  h = remember(h, "one", idea, false);
  h = remember(h, "two", idea, true);
  assert.equal(h.length, 2);
  assert.equal(taste(h, "one")[0][1], "avoid");
  assert.equal(remember(h, "one", idea, false).length, 1);
});
