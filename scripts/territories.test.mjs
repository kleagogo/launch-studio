import { test } from "node:test";
import assert from "node:assert/strict";
import { referencesFor, shortlist } from "../src/projects/territories.ts";
import { research } from "../src/projects/agents.ts";
import editorial from "../src/projects/editorial.json" with { type: "json" };
const make = (i) => ({
  motive: ["control", "craft", "growth"][i % 3],
  medium: ["paper collage", "still life", "woodcut"][i % 3],
  subject: ["letterpress", "atlas", "fields"][i % 3],
  promise: ["Creative autonomy", "Small details", "Audience expansion"][i % 3],
  fit: 95 - i,
});
test("high scores cannot promote three variations on a single premise", () => {
  const all = Array.from({ length: 12 }, (_, i) => ({
    ...make(i),
    fit: i % 3 === 0 ? 100 : 75,
  }));
  assert.equal(research.shape.territories.safeParse(all).success, true);
  assert.equal(
    research.shape.territories.safeParse(all.slice(1)).success,
    false,
  );
  const result = shortlist(all);
  for (const key of ["medium", "subject", "motive", "promise"])
    assert.equal(new Set(result.map((t) => t[key])).size, 3);
  for (const key of ["medium", "motive", "promise", "subject"])
    assert.throws(
      () => shortlist(all.map((t) => ({ ...t, [key]: all[0][key] }))),
      /too similar/,
    );
});
test("reference selection crosses fields and excludes prior URLs on revision", () => {
  const a = referencesFor("coffee packaging", []);
  const b = referencesFor("brand identity archive", [], a);
  assert.ok(a.some((s) => s.includes("coffee")));
  assert.ok(b.some((s) => s.includes("archive")));
  assert.ok(b.every((s) => !a.includes(s)));
  assert.equal(
    new Set(a.map((url) => editorial.find((s) => s.url === url).library)).size,
    3,
  );
});
import { replacementSet } from "../src/projects/territories.ts";
test("a replacement cannot copy another winning strategy", () => {
  const originals = [0, 1, 2].map(make);
  const conflict = { ...originals[0], fit: 100, subject: "bridge" };
  const safe = { ...originals[1], fit: 90, subject: "lighthouse" };
  assert.deepEqual(replacementSet([conflict, safe], originals, [1]), [
    originals[0],
    safe,
    originals[2],
  ]);
});
