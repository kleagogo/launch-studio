# Campaign workflow

Start at the root. Solo and established projects can each be early-stage or live. Choose a goal, review extracted text and proposed copy, and correct the brief. The browser edition uses Jina Reader for public page URLs when enabled. Pitho and 10X.ing have saved readings. Local server imports read websites directly. Public repository requests go to GitHub. Avoid private information on shared previews.

Keep individual elements or choose free exploration. Supply a color reference to sample a palette locally without saving its pixels. Direction rankings reflect local votes for layout, type, color pairing and pace. Notes are not model training. The renderer combines authored composition families and category-specific graphics. It can repeat, especially for unfamiliar products.

Choose a direction for the current project to make three graphics each for Instagram, X, LinkedIn and the Product Hunt gallery. Export the graphics and captions together. Launch copy includes a separate thumbnail, listing, maker comment, email, changelog and checklist. Record the film separately. Keep the tab visible and check captured content before sharing.

Hosted campaigns stay in memory until reload. Local projects use browser storage subject to quota. No background reporting runs. See the manual vision trial below.

Run node --test scripts/{projects,campaign,studio}.test.mjs to test parsing, stage-aware copy and direction diversity.

## AI brand studio

Start with npm run vision. Import a website, review its claims, and lock any assets you want to keep. In Directions enter the temporary Studio token and choose Generate three visual directions. This explicit action starts seven paid requests including three separate gpt-image-1.5 generations. A strategy pass interprets the imported facts and rendered studies. A research pass evaluates up to three public gallery thumbnails. A director proposes three concepts. The studio renders each and submits a contact sheet for critique.

Produce campaign triggers up to 17 additional requests for copy, artwork, review and one revision round for up to three weak supporting images. The chosen cover and Product Hunt proof screens are protected. The final review keeps the higher scoring version. Stop cancels pending browser work. Completed or in-flight requests can still be billed. Image access may require organization verification. Export before closing the page because large images may exceed browser storage.

Motion uses short ease-outs, subtle press feedback and staggered reveals inspired by Emil Kowalski’s writing at https://emilkowal.ski/. Reduced motion disables these interface transitions.

## Vision trial

Use a dedicated OpenAI API project with billing and Responses API access. Keep auto-recharge off for a small prepaid trial. API usage is billed separately from ChatGPT.

Run `npm run vision` from the repository after installing dependencies. Enter the key at the hidden terminal prompt, never in the browser or chat. The key stays in the server process environment. Keep the terminal private. Open http://127.0.0.1:4188 and use the temporary Studio token printed in the terminal for the AI panels. Stop with Ctrl+C. The standalone HTML and public preview have no server or AI panels.

- Directions → AI art direction sends the brief, feedback and a sheet of nine renders. It returns three written concepts in row order. It does not redraw the posters.
- Assets → AI visual critique sends the selected graphic and a contact sheet of all twelve. The result includes a weighted score and a revision suggestion.
- Both actions can include up to three public gallery thumbnails from the checked-in manifest. Failed downloads are omitted. Only send content you have permission to share. Responses requests use gpt-4.1-mini with store disabled, no tools, at most 5,200 output tokens and no automatic retries.
- Each provider request reserves one of 25 total calls before contacting the provider. Failed calls count. Local reservations live in .studio-trial/campaign-v2 (a fresh 25-call allowance for this version) and persist across restarts in this checkout. Deleting the directory, switching databases or starting another checkout resets this protection. This is a request limit, not a financial guarantee.
- For a private hosted server use HTTPS and a secret manager for OPENAI_API_KEY, LAUNCH_STUDIO_VISION=1, a random STUDIO_ACCESS_TOKEN of at least 32 characters and DATABASE_URL for shared Neon usage tracking. Apply migrations with npm run db:migrate. Never use VITE_ variables for secrets. The token grants access to the shared trial. Do not distribute it to public users.
