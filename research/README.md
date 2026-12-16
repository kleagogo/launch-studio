# What should inform a campaign?

One end-to-end example is in pitho/brief.json. The PNG files preserve the first manual design study. The app now renders new slides from an editable campaign. Treat identity rules, inferred visual motifs and confirmed product facts separately.

| Decision | Tool or reference | Implementation |
|---|---|---|
| Capture identity | [Firecrawl branding extraction](https://docs.firecrawl.dev/features/scrape), [Brandfetch](https://docs.brandfetch.com/docs/brand-api) | Use explicit brand rules first. The built-in reader samples HTML and brand.config.ts locally. No vendor keys required. |
| Find a change | [GitHub pull requests](https://docs.github.com/en/rest/pulls/pulls) and [releases](https://docs.github.com/en/rest/releases/releases) | Commit titles suggest topics. Read the change and confirm availability independently. The [section link commit](https://github.com/kleagogo/brandportal/commit/21490123727c978ad375b84f1e879ee0f691ab29) is a working example. |
| Check delivery | [PostHog flags](https://posthog.com/docs/feature-flags) | Partial rollout matters. A merged change alone never unlocks a release notice. |
| Capture proof | [Playwright](https://playwright.dev/docs/screenshots), [PySceneDetect](https://www.scenedetect.com/docs/latest/) | Use a real workflow image or a labeled illustration. The Pitho video was sampled with FFmpeg. General video analysis remains future work. |
| Preserve voice | [Jasper Brand Voice](https://www.jasper.ai/brand-voice), [structured outputs](https://platform.openai.com/docs/guides/structured-outputs) | Use a typed campaign brief and channel drafts. Brand interpretation and copy rules still need editorial review. |
| Review and delivery | [Promptfoo assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/), [Buffer](https://buffer.com/developers) | Current checks cover source parsing, status, draft length and format. Keep distribution separate from generation. |

These are research references. None of the third-party marketing, AI or publishing services is connected to this prototype.
