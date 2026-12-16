import test from "node:test";
import assert from "node:assert/strict";
import {
  compose,
  infer,
  sections,
  versions,
  warnings,
} from "../src/campaign/brief.ts";
import {
  publicUrl,
  publicIP,
  repoName,
  extractSite,
  extractGuide,
} from "../src/campaign/source.server.ts";
test("founder pitch becomes a hypothesis without shipping claims", () => {
  const brief = infer(
    "A tool that helps freelance designers write polite payment reminders without chasing clients by hand.",
    "idea",
  );
  assert.equal(brief.audience, "freelance designers");
  assert.match(brief.problem, /overdue/);
  assert.notEqual(brief.hook, brief.feature);
  const posts = compose({ ...brief, shipped: true });
  assert.equal(posts.Changelog, "");
  assert.match(posts.LinkedIn, /exploring/);
  assert.match(posts.Instagram, /Concept/);
});
test("manual facts override inferred fields", () => {
  const b = infer(
    "Brand: Finch\nAudience: studios\nFeature: Export PDF pages\nProblem: Too many files\nResult: A single document",
    "product",
  );
  assert.equal(b.brand, "Finch");
  assert.equal(b.problem, "Too many files");
  assert.equal(b.result, "A single document");
});
test("changelog requires explicit confirmation, not evidence alone", () => {
  assert.equal(compose(sections).Changelog, "");
  const posts = compose({ ...sections, shipped: true });
  assert.match(posts.Changelog, /Logo section/);
  assert.ok(posts.X.length < 280);
  assert.equal(new Set(Object.values(posts)).size, 4);
  assert.ok(
    warnings(versions, { ...posts, LinkedIn: "Full history" }).some((s) =>
      s.includes("retention"),
    ),
  );
});
test("public site extraction deduplicates headings and discards scripts", () => {
  const info = extractSite(
    "<title>Product summary | Echo</title><script>hidden</script><h1>One message</h1><h1>One message</h1><video></video>",
  );
  assert.deepEqual(info.copy, ["One message"]);
  assert.equal(info.name, "Echo");
  assert.ok(info.video);
  const guide = extractGuide(
    "name: 'Echo', hex: '#ff0011', 'brand-voice': { body: `Be brief` }",
  );
  assert.equal(guide.voice, "Be brief");
  assert.equal(guide.colors[0], "#ff0011");
});
test("intake accepts public HTTPS URLs and GitHub slugs only", () => {
  assert.equal(
    repoName("https://github.com/kleagogo/brandportal.git"),
    "kleagogo/brandportal",
  );
  assert.throws(() => repoName("https://other.invalid/repo"));
  for (const url of [
    "http://example.org",
    "https://127.0.0.1",
    "https://example.org:8080",
    "https://user:pw@example.org",
    "https://localhost",
  ])
    assert.throws(() => publicUrl(url));
  for (const addr of ["192.168.0.2", "127.0.0.1", "169.254.1.1", "::1"])
    assert.ok(!publicIP(addr));
});
