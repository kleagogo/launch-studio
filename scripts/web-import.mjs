// Browser edition has no server credentials. Public URLs go to Reader only when enabled.
export async function webImport(_, options) {
  const { site, repo } = JSON.parse(options.body);
  const saved = window.snapshot;
  const result = { site: null, repo: null, errors: [] };
  if (site) {
    if (/^(?:https:\/\/)?(?:www\.)?pitho\.io\/?$/i.test(site.trim()))
      result.site = saved.site;
    else if (/^(?:https:\/\/)?(?:www\.)?10x\.ing\/?$/i.test(site.trim())) {
      result.site = window.tenSite;
      result.errors.push("Using a saved reading of the 10X.ing homepage.");
    } else if (!JSON.parse(options.body).reader)
      result.errors.push(
        "Enable Jina Reader for public website imports, or paste the page copy.",
      );
    else
      try {
        const u = new URL(
          /^https?:\/\//i.test(site) ? site : "https://" + site,
        );
        if (
          u.protocol !== "https:" ||
          u.port ||
          u.username ||
          u.password ||
          u.search ||
          !/^([\w-]+\.)+[a-z]{2,}$/i.test(u.hostname) ||
          /\.(local|internal|localhost)$/i.test(u.hostname)
        )
          throw Error();
        u.hash = "";
        const response = await fetch("https://r.jina.ai/" + u.href, {
          credentials: "omit",
          referrerPolicy: "no-referrer",
          signal: AbortSignal.timeout(20000),
        });
        if (!response.ok) throw Error();
        const raw = (await response.text()).slice(0, 120000);
        const title = raw.match(/^Title: (.*)/m)?.[1]?.split(/ [|—–-] /)[0];
        const body = raw.split("Markdown Content:").pop() || "";
        const clean = (s) =>
          s
            .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
            .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
            .replace(/^[#>*\s-]+/, "")
            .replace(/\*\*|_/g, "")
            .replace(/,\d*([a-z])/gi, ", $1")
            .replace(/,\d+ /g, ", ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 320);
        const start = body.search(/^#{1,2}\s+|^.+\n={3,}/m);
        let copy = body
          .slice(Math.max(start, 0))
          .split(/\n\s*\n/)
          .map(clean)
          .filter(
            (s) =>
              s.length > 4 &&
              !/^(cookie|skip to|sign in|log in|accept all|warning:|access denied)/i.test(
                s,
              ),
          )
          .slice(0, 24);
        if (
          !copy.length ||
          /captcha|just a moment|403 forbidden|security checkpoint/i.test(
            title + " " + copy[0],
          )
        )
          throw Error();
        const domain = u.hostname.replace(/^www\./, "").split(".")[0];
        const parts = copy[0].split(/(?<=[.!?])\s+(?=[A-Z])/);
        if (copy[0].length > 90 && parts.length > 1)
          copy = [parts[0], parts.slice(1).join(" "), ...copy.slice(1)];
        copy = [...new Set(copy)].filter(
          (s, i) =>
            i === 0 ||
            !(
              /^(get started|request a demo|sign up|new workbench|workspace home|learn more|read more|pricing)/i.test(
                s,
              ) || /^(?:[A-Z][\w-]*\s*){5,}$/.test(s)
            ),
        );
        const prose = copy
          .slice(1, 9)
          .find(
            (s) =>
              s.length > 42 &&
              s.length < 245 &&
              /[.!?]$/.test(s) &&
              !/[→|]/.test(s) &&
              /\b(the|and|to|on|for|your|with|you|we|is|from)\b/i.test(s),
          );
        result.site = {
          name:
            title && title.length < 32
              ? title
              : domain.charAt(0).toUpperCase() + domain.slice(1),
          description: prose || copy[0],
          copy,
          colors: [],
          video: false,
        };
        result.errors.push(
          "Public page text via Jina Reader. Palettes are suggestions.",
        );
      } catch {
        result.errors.push(
          "Reader could not access that page. Try a public HTTPS URL without query parameters, or paste the main text.",
        );
      }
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
