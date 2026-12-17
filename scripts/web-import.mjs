// Browser edition has no server credentials. Read public GitHub content only.
export async function webImport(_, options) {
  const { site, repo } = JSON.parse(options.body);
  const saved = window.snapshot;
  const result = { site: null, repo: null, errors: [] };
  if (site) {
    if (/^(?:https:\/\/)?(?:www\.)?pitho\.io\/?$/i.test(site.trim()))
      result.site = saved.site;
    else
      result.errors.push(
        "Paste the website text in this browser edition. Live website reading requires the server.",
      );
  }
  if (repo) {
    const slug = repo
      .trim()
      .replace(/^https:\/\/github\.com\//i, "")
      .replace(/\/$/, "")
      .replace(/\.git$/i, "");
    try {
      if (!/^[a-z0-9-]+\/[a-z0-9_-][a-z0-9._-]*$/i.test(slug)) throw Error();
      const get = async (url) => {
        const response = await fetch(url, {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw Error();
        return response;
      };
      const commits = await (
        await get(
          "https://api.github.com/repos/" + slug + "/commits?per_page=5",
        )
      ).json();
      const sha = commits[0].sha;
      if (!/^[a-f0-9]{40}$/.test(sha)) throw Error();
      const content = (path) =>
        get(
          "https://raw.githubusercontent.com/" + slug + "/" + sha + "/" + path,
        )
          .then((r) => r.text())
          .catch(() => "");
      const [readme, config, description] = await Promise.all([
        content("README.md"),
        content("brand.config.ts"),
        get("https://api.github.com/repos/" + slug)
          .then((r) => r.json())
          .then((v) => v.description)
          .catch(() => ""),
      ]);
      const guide = {
        name: config.match(/\bname:\s*['"]([^'"]+)/)?.[1] || "",
        tagline: config.match(/\btagline:\s*['"]([^'"]+)/)?.[1] || "",
        voice:
          config
            .match(/['"]brand-voice['"]:\s*\{\s*body:\s*`([^`]+)`/)?.[1]
            ?.replaceAll("\\n", " ")
            .slice(0, 450) || "",
        colors: [...config.matchAll(/hex:\s*['"](#[0-9a-f]{6})['"]/gi)]
          .slice(0, 6)
          .map((m) => m[1]),
      };
      result.repo = {
        slug,
        sha,
        guide,
        summary:
          description ||
          readme
            .replace(/<[^>]*>/g, " ")
            .replace(/!?\[[^\]]*\]\([^)]*\)/g, " ")
            .split(/^## /m)[0]
            .replace(/^# .*/m, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 340),
        changes: commits.map((c) => ({
          sha: c.sha,
          title: c.commit.message.split("\n")[0].slice(0, 130),
        })),
      };
    } catch {
      if (slug.toLowerCase() === "kleagogo/brandportal") {
        result.repo = saved.repo;
        result.errors.push(
          "Using saved Pitho details because GitHub did not respond.",
        );
      } else
        result.errors.push(
          "Cannot read this public repo. Check the URL or paste your notes.",
        );
    }
  }
  return { ok: true, json: async () => result };
}
