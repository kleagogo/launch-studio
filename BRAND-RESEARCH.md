# Brand research and access

## Choose a source by the decision you need to make

| Question | Preferred sources | Look for |
|---|---|---|
| What should a new identity feel like? | [Rebrand](https://www.rebrand.gallery/), [The Brand Identity](https://the-brandidentity.com/) | A wordmark, type and graphic device that still work apart from each other. Check the full identity in different applications. |
| Which elements of an existing brand should stay? | [Branding Style Guides](https://brandingstyleguides.com/), [Design System Hunt](https://www.designsystemhunt.com/), official guidelines and authorized Figma files | Approved variants, accessibility, spacing, typography, motion and exceptions. |
| How can the product prove the headline? | [Mobbin](https://mobbin.com/mcp), [SaaSFrame](https://www.saasframe.io/mcp) | One user goal, a real starting screen, a visible action and the changed state. |
| What makes a landing page memorable? | [Curated](https://www.curated.design/mcp/), [Lapa Ninja](https://www.lapa.ninja/mcp/), [Siteinspire](https://www.siteinspire.com/) | Compare the first viewport with the first piece of evidence. Describe what can be removed. |
| How should it move? | [Design Spells](https://www.designspells.com/), [Emil Kowalski](https://emilkowal.ski/) | Identify the trigger, timing, easing and the moment when motion should stop. |

For a new project collect a close precedent, a reference outside the category and a direction the owner dislikes. Record what worked separately for composition, type, color, voice and timing. Reject any direction whose claim depends on an unverified number or whose art only works for the reference brand. Reference material is for inspection. Check rights before reusing assets.

## What runs now

The generator has product-specific rules and original Canvas graphics. The small set of design observations in src/projects/taste.json comes from inspecting public examples. Keyword matching selects the related notes. A few rules influence typography. The notes do not imply access to paid galleries.

The domain lookup in src/projects/brand-cues.json joins [SVGL](https://api.svgl.app) with [Simple Icons](https://github.com/simple-icons/simple-icons). It keeps names and optional hex values. It includes 555 unambiguous or manually aliased domains, 337 with a suggested color. Run node scripts/refresh-brands.mjs to refresh manually. A logo color can differ from a campaign palette. Verify with the brand owner. No third-party logo is embedded from these services.

[Microlink](https://api.microlink.io/?url=https%3A%2F%2F10x.ing) returned stale copy and a testimonial portrait for 10X.ing. It is excluded from automatic decisions. [Brandfetch](https://docs.brandfetch.com/) returned HTTP 402 without credentials. It is not enabled.

## MCP research bridge

The four remote servers below returned HTTP 401 on unauthenticated initialization. No paid results were retrieved. The CLI is for operator research. It never sends project inputs automatically. The browser does not need these accounts. Connect using each provider’s documented OAuth flow in a compatible client. For providers issuing a bearer token, supply it via the named environment variable in a trusted server shell. Do not commit credentials.

| CLI argument | Endpoint | Environment variable |
|---|---|---|
| rebrand | https://mcp.rebrand.gallery/mcp | REBRAND_MCP_TOKEN |
| curated | https://curated.design/api/mcp/ | CURATED_MCP_TOKEN |
| lapa | https://mcp.lapa.ninja/mcp | LAPA_MCP_TOKEN |
| saasframe | https://www.saasframe.io/api/mcp | SAASFRAME_MCP_TOKEN |

Run `node scripts/design-mcp.mjs curated` to discover advertised tools. To query, pass the exact advertised search tool as the second argument and its JSON arguments as the third. The bridge only permits advertised search methods. Authenticated calls are unverified and may consume credits. Rebrand documents Pro access for search. Check plan limits before use.

[Mobbin](https://mobbin.com/mcp), [Firecrawl](https://docs.firecrawl.dev/mcp-server) and [Figma](https://developers.figma.com/docs/figma-mcp-server/) also have connector options. Connecting a chat tool does not silently grant permissions to the published app.

## Brand inspiration in Directions

The optional source picker stays inside the direction step. Search 303 public links from nine libraries by title, category or provider. These include index pages, guides, category links and customer stories. Mobbin links lead to its public entry points and customer stories, without accessing its private screen database. Browse links open at the provider. Save a link with a note to include it in inspiration.txt in the campaign ZIP. Free text is for review only.

Six manually authored studies are actionable. Ghia informed the printed label, Owner the illuminated stage, Resend a low-contrast editorial background, Notion Calendar the floating interface cues, Mailchimp the highlighted action and Trust the single-color reveal. The sources were inspected on public brand or gallery pages. The color values and shapes are original interpretations. No reference images, logos or footage are bundled. These are design rules, not model training.

## Per-project search

The browser tries to refresh the public Rebrand, Branding Style Guides and Curated listings via Jina Reader during review. These requests contain only the gallery URLs. The offline edition uses the bundled index. Open Library research to see which listings returned usable links.

The ranking code in src/projects/research.ts compares the brief, related terms, pins and measured studies. It keeps 40 leads with a cap of nine per provider. Each direction pairs a measured reference with a different source. A listing match alone does not establish a visual match. The interface distinguishes name matches, cross-category studies and measured thumbnails. Route order also depends on the available proof, launch goal and saved preferences. The six hand-authored studies can override the automatic treatment.

Run node scripts/measure-library.mjs to rebuild thumbnail statistics. The checked-in profiles cover 55 public listing images. Palette, edge density and focal third describe the thumbnail only. No source artwork is bundled by this step. This is deterministic retrieval and procedural illustration with a small variation by round. It does not train a model or inspect every linked case study.

Run `node scripts/refresh-library.mjs` to refresh link metadata from public landing pages or provide a directory of saved HTML files named by hostname as its first argument. The refresh is independent of the authenticated MCP bridge. Review source terms before refreshing. Run `node --test scripts/projects.test.mjs` before rebuilding the previews.


## Editorial research for the local AI workflow

Run `node scripts/editorial.mjs` to refresh public listing metadata from The Brand Identity, BP&O and Fonts In Use. It accepts a directory of saved listing HTML files named by hostname with the .html extension. The manifest contains 41 entries, storing links, dominant color and image entropy. No original pixels are checked in. The run selects editorial references by brief terms and rotates the remaining picks. It combines these with the measured library index. The server fetches only manifest images for reference analysis and drops tiny or unavailable files. A review round excludes all previously attempted reference URLs. Are.na and Cosmos are not connected in this workflow.
