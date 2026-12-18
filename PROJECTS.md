# Website to three brand directions

Run `npm run vision` and enter the key at the hidden prompt. The API key lives in the server process. Open http://127.0.0.1:4188 and submit one public website. If the server is already running on your Mac, pull code updates in a second terminal and reload the page. A static preview shows only local studies.

The importer reads public copy, colors, fonts and up to three candidate images on the same origin. It uses the first qualifying image, if present, as site evidence. It does not sign in, play videos or assume an image is a screenshot. The brief, selected imagery, browser preferences and generated examples go to OpenAI. Submit only material you can share.

## What happens in one run

1. A strategist assesses audience, maturity, the customer problem and alternatives from the supplied information. Competitor judgments are hypotheses unless supported by the source.
2. A visual researcher studies up to six available reference thumbnails and proposes twelve routes. The selector scores 220 triples for relevance and difference. Matching motives, visual media, subjects or promises disqualify a pair.
3. A director develops three identities. Each image request asks for a square of four coordinated scenes. The browser cuts the sheet into four pictures. Off-center cuts can leave seams. Typography and copy are drawn separately. Expand each identity to see its visual reference when available, voice, hierarchy, motion notes, social applications and critique.
4. A critic sees three rows of three rendered applications. A score below 85, repeated imagery or duplicate image data triggers one revision round using new references. Each replacement must improve the score or resolve repetition and preserve the other directions. Remaining issues are shown. Votes stay in this browser (40 most recent) and up to four examples inform later runs.

## Spending and recovery

A clean run makes seven billable model requests. A revision round adds at most six. Catalog lookups do not generate images. Manual retries can add charges. Completed steps are cached while the page is open. Refreshing discards them.

The original 25-request allowance counts failed attempts. When fewer than 13 remain on a local checkout, the form offers **Start paid run** with a separate 13-request maximum valid for one hour. This requires an explicit submission and does not reset or spend the remaining trial allowance. The local option requires a same-origin request to the loopback server and is unavailable for database-backed deployments. These limits count requests, not dollars. OpenAI billing is separate.

Run `node --test scripts/{projects,campaign,studio,vision,territories}.test.mjs` to check imports, ranking, provider contracts, revision rules and preferences.
