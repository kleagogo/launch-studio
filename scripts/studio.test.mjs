import test from "node:test";
import assert from "node:assert/strict";

import { directions, layouts } from "../src/studio/catalog.ts";
import { affinity } from "../src/studio/engine.ts";
test("50 distinct direction names", () =>
  assert.equal(new Set(directions.map((d) => d.name)).size, 50));
test("100 unique spatial masks, disjoint title and art", () => {
  assert.equal(
    new Set(layouts.map((l) => JSON.stringify([l.text, l.art, l.mask]))).size,
    100,
  );
  layouts.forEach(({ text: [x, y, w, h], art: [a, b, c, d] }) =>
    assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y),
  );
});
test("votes generalize by reason, with opposite signs for rejection", () => {
  const votes = { "0:0:123:brand:headline::1": 1 };
  assert.ok(affinity(votes, 4, 36) > 0);
  assert.equal(affinity(votes, 2, 0), 0);
  assert.ok(affinity({ "0:0:123:brand:headline::2": -1 }, 2, 1) < 0);
  assert.equal(affinity({ "0:0:123:brand:headline::2": -1 }, 2, 6), 0);
});
