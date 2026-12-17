# Launch Studio

[**Open Launch Studio in your browser**](https://htmlpreview.github.io/?https://raw.githubusercontent.com/kleagogo/launch-studio/feature/taste-studio/docs/index.html)

The Kit tab opens the Pitho campaign with three posts per platform, a 24-second film and a Product Hunt package. Campaigns still generates a separate editable three-slide brief. The browser edition runs through GitHub HTML Preview. It loads the visual library from GitHub on demand, reads public GitHub repositories, and includes the Pitho example. Paste website copy for other brands. Ratings last for the current page session. Use public materials in this third-party preview.

Generate the web entry with `node scripts/standalone.mjs --web` after `npm run build`. JavaScript dependencies are locked in the root and film package lockfiles. The reference importer uses Python packages pinned in `scripts/requirements.txt`. The app and film have separate package manifests.

**Offline option**

Download [Launch-Studio.html](./Launch-Studio.html) using GitHub’s download button and open the saved file in your browser. The file includes the interactive studio, Pitho examples, and all 1,000 studies. Use pasted notes for your own campaign. Live URL imports require the server.

Start a campaign at `/`. The Studio tab creates alternative 4:5 posters. Compare with the original ten Pitho posts at `/pitho`. The Pitho launch film is in `film/` and `public/launch/pitho-hub.mp4`.

## Campaigns

- **New idea** starts with a sentence or labeled notes. Review the inferred audience, feature, problem, outcome, and CTA. Concept posts invite feedback and cannot generate a release announcement.
- **Existing brand** accepts a public HTTPS page, a public GitHub repository, pasted copy, or a combination. Review the evidence and choose a customer-facing change. Only mark a change live after checking availability. The Changelog draft requires explicit confirmation. The app does not publish to any social account.
- **Pitho example** includes approved versions and direct links to a hub section. Select Direct section links and follow the destination to [verify the result](https://app.pitho.io/demo?section=logo). The version stack is an illustration. The section view is a screenshot of the demo. The [eye film](https://pitho.io/) still, original SVG and [brand guide](https://github.com/kleagogo/brandportal/blob/c6336785942670dd975ab31a212994d1559db6a6/brand.config.ts) informed the visual treatment. The initial campaign study is in research/pitho.

Select the draft channel to edit it. Export drafts downloads the brief, sources and copy as JSON. Each slide downloads separately. Regenerating or switching starting points replaces unsaved changes. Uploaded images remain in memory. The campaign editor does not learn from the Studio tab's ratings.

### Source limits

The server reads public HTML, up to five GitHub commit titles, README.md and brand.config.ts at the latest retrieved revision. It uses no private repo credentials. It does not execute brand code, run a JS browser, analyze arbitrary films, or establish deployment status. Only site and repo URLs go to the server. Avoid putting secrets in URLs. Use pasted notes for private sources. Source extraction and copy drafting use rules and templates. Pitho has additional hand-authored campaign material. Other brands can supply their own logo, visual, colors and voice. Review suggested claims and channel lengths. The character counter is approximate for X.

The source reader is intended for a private workspace. Before offering a shared service, enforce authenticated quotas and outbound network restrictions at the hosting layer, including the proxy. The reviewed implementation of [asset versions](https://github.com/kleagogo/brandportal/blob/c6336785942670dd975ab31a212994d1559db6a6/app/components/hub/AssetsSection.tsx) keeps three uploads. Avoid generic claims of unlimited history.

### Offline edition and tests

After building, `node scripts/standalone.mjs` bundles the client, the Pitho example and 1,000 studies into artifacts/Launch-Studio.html. The single file supports pasted notes and saved Pitho sources. Live imports require the hosted version. Run `node --test scripts/campaign.test.mjs scripts/studio.test.mjs` for focused checks.

## Studio

Use Node 24, `npm ci`, then `npm run dev`. For verification run `npm run typecheck`, `npm run build` and `node --test scripts/studio.test.mjs`.

Enter a brand and headline, choose an optional accent or Ink & paper, and generate six proposals. Fix one direction to compare layouts, or fix one layout to compare art directions. Fixing both renders one poster. The Pitho example uses its shipped logo. Other brands use text. Each PNG is 1080 × 1350.

The renderer is procedural. Each of the 50 recipes in src/studio/catalog.ts has a palette, type category, source collection and drawing routine in art.ts. The 100 layouts are 20 spatial arrangements crossed with open, circular, triptych, arch and rotated framing. A matching study influences the accent by default. Pinning a reference favors its collection and sampling its palette. An explicit color or Ink & paper overrides the sampled accent. Image directions (Museum proof, Studio contact, Fog lens, Winter diptych, Sunprint, Cinema still and Bookplate) incorporate the artwork. Small source images may soften at export size.

## Sources and selection

The 1,000 works are from [Cleveland Museum of Art Open Access](https://github.com/ClevelandMuseumArt/openaccess). Only records marked CC0 with an image were considered. Source links, titles, artists, dates and media are in public/studies.json. Local WebP thumbnails are in public/studies. The curatorial filters cover graphic prints, printed type, surface rhythm, objects, photography, ink, color, negative space, ornament, silhouette and horizon studies. Selection is automated with a contact-sheet review. These are historical examples for composition study, not a dataset of contemporary ad performance.

To rebuild in a **fresh output directory**, use Python 3.11+ with Pillow and NumPy and run `python /path/to/scripts/studies.py /path/to/data.csv` with the museum's LFS-resolved CSV. Selection uses medium, title, size, aspect, grayscale contrast and perceptual deduplication at 16 × 16. The exact upstream files may change. The checked-in index is the release snapshot. Detail and focus are estimates of local intensity changes, not semantic labels.

The library takes cues from [10M](https://www.10m.co/) for color discovery and Emil Kowalski’s [Agents with Taste](https://aiforui.dev/agents-with-taste) for explicit design reasoning. Neither supplies the image files.

## Review and preferences

Each rendered concept gets a heuristic score from headline contrast, type size, wrapping, accent visibility, brand length and sampled foreground coverage. This cannot judge message quality, originality or audience response. Source work and direction intent are shown alongside each review.

Choose Overall, Type, Layout or Art direction before approving or rejecting a concept. Click the same vote to undo. One rating per concept is kept in browser local storage (launch-studio.feedback.1), including brief text in the key. It is local to this browser and origin. Future generations combine signed votes for shared attributes with exploration, then rank finished posters using technical scores and preference weights. No account, external model training or cross-device syncing is involved.


## Pitho demo kit

Live page captures in launch/demo come from https://app.pitho.io/demo with the section parameter matching each filename. The style decisions in launch/direction.json are human annotations. The renderer implements the layout, palette, photo crops and typography in scripts/kit.mjs. Run node scripts/kit.mjs and bash scripts/kit-film.sh launch/end.png to reproduce the artwork and movie. The film needs FFmpeg and the original Pitho video. Kit.tsx pins public media to a verified GitHub revision. Update the pin after regenerating. The museum studies remain internal to the layout experiments. They do not determine the Pitho campaign.
