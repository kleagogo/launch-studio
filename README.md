# Launch Studio

Create 4:5 social posters at `/`. Compare with the original ten Pitho posts at `/pitho`. The Pitho launch film is in `film/` and `public/launch/pitho-hub.mp4`.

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
