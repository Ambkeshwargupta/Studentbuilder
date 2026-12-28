# StudentBuilder

**Find the openings that don't find you.**

StudentBuilder is an independent, official-source-first student opportunity index covering institute research, internships, student leadership, open source, hackathons, student benefits and scholarships.

## What is live in this repository

- A responsive student opportunity marketplace with compact category navigation, organisation/location/type/source/deadline filters, client-side pagination, dynamic opportunity detail pages, and saved listings stored locally in the browser. The discovery desk combines the human-reviewed public index with the separate editorial radar while preserving a distinct provenance label on every card.
- A rotating search worker using Tavily and Exa, Firecrawl page extraction, Groq structured extraction and OpenRouter fallback, now with an expanded India + international opportunity taxonomy.
- A curated registry of 67 official and discovery sources in `sources/monitor.json`, including Indian public institutions, IIT/IISc research pages, global open-source programmes, international research and scholarship portals, and opportunity discovery platforms. Sources are checked on a six-hour schedule with low-cost conditional HTTP requests and page-content hashes.
- RSS/Atom feed ingestion from `sources/feeds.json`.
- A durable candidate queue in `data/discovered/queue.json`, with retries and bounded processing so unused discoveries are not discarded when daily API limits are reached.
- A human-review queue in `data/discovered/pending.json`, with source-authority classification and an explicitly heuristic lead-completeness score to help reviewers prioritise evidence gaps.
- A public crawler status dashboard at `crawler.html`.
- A separate Major Opportunity Radar at `major-opportunities.html`, with 13 curated picks, source-quality badges, deadline-aware status, searchable category/source filters and clear eligibility/benefit details. Unstop discoveries are labelled as platform listings and never masquerade as official approvals.
- A daily freshness checker that temporarily hides stale verified listings and reconciles exact numeric deadlines in the Major Opportunity Radar against the Asia/Kolkata date. Expired editorial picks are labelled closed pending organiser re-check; extensions are not assumed.
- A same-origin Vercel Function at `/api/opportunities` that reads **only** `data/discovered/verified.json` and exposes human-reviewed open/upcoming records. The frontend separately reads `data/major-opportunities.json`; official editorial picks and platform listings keep their own labels and do not become verified API records.
- A daily GitHub Actions workflow and a manual workflow trigger.

The Major Opportunity Radar is a curated editorial shortlist with explicit source badges and India-time deadline expiry. It is separate from the verified-only public feed; Unstop listings remain platform-sourced and carry a clear organiser-recheck warning.

The discovery desk can still show source-attributed editorial picks when the human-reviewed feed is empty. Pending crawler leads are never published to the page. Saved opportunities are stored locally in the visitor's browser; they are not synchronised to an account.

The worker creates **review leads**, not verified listings. AI status claims and model confidence are not sufficient proof that applications are open. Only records checked against the exact current organiser cycle, eligibility, application state and an organiser/authorised application URL may be published to the verified feed. Ambiguous items stay in the review queue. See [docs/review-workflow.md](docs/review-workflow.md).

## Pages

- `index.html` — compact search-first homepage with a live, source-linked opportunity shelf
- `opportunities.html` — marketplace search desk with category, status, geography, mode, type, organisation, deadline, source and sort filters
- `opportunity.html?id=...` — dynamic opportunity detail page for records in the existing public data sources
- `assets/css/marketplace-v4.css` — Inter-based product design system and responsive marketplace layout
- `assets/js/marketplace-data.js` — shared data normalisation, provenance labels, safe links and browser-local saved state
- `assets/css/marketplace-v3.css` — editorial commerce design system shared across the public pages
- `assets/css/premium.css` — supporting responsive components and reduced-motion safeguards
- `assets/js/premium-ui.js` — accessible reveal motion and live monitored-source count
- `explore.html` — source map and publisher directory
- `opportunities.html` — human-reviewed, current opportunity listings
- `major-opportunities.html` — curated high-impact picks from official sources and labelled Unstop organiser listings
- `data/major-opportunities.json` — source-attributed editorial shortlist; separate from the verified-only public feed
- `sources.html` — source watchlist
- `method.html` — discovery and verification standard
- `contribute.html` — suggest a source through a pre-filled GitHub issue
- `crawler.html` — public crawler health, source coverage, queue and alert dashboard

## Discovery pipeline

1. Rotate through category-specific search queries so a bounded search budget covers research, government/private internships, scholarships, hackathons, student leadership, open source and benefits over successive runs. Three of the twelve searches per run are reserved for Unstop-specific public listing discovery.
2. Read RSS/Atom feeds and monitor the curated publisher registry. Official pages are checked every six hours; already verified opportunity pages are added to the watchlist automatically.
3. Use ETag / Last-Modified where available and compare normalized page-content hashes when servers do not support conditional requests.
4. Add first-time source baselines and meaningful page changes to a durable queue. Existing source URLs are not treated as proof that a page has not changed.
5. Deduplicate queue entries, prioritise changed source pages, and preserve failed work with exponential retry backoff. A queue item is removed only after a successful review-lead extraction or a positive determination that the page is not a concrete opportunity.
6. Check `robots.txt` and skip pages when access rules disallow crawling or cannot be checked. The monitor does not bypass logins, paywalls, CAPTCHAs or access controls.
7. Scrape a bounded number of due queue items through Firecrawl, then ask Groq for explicit facts and supporting quotes. OpenRouter is the configured fallback.
8. Validate evidence quotes against page text. All extracted records remain in pending.json until a person checks the original organiser page.
9. Re-check verified records daily. A passed explicit numeric deadline, stale human verification or a changed monitored source page puts the listing into review_required; it disappears from public results until a human restores it.

Search runs twice daily at 08:47 and 20:47 India Standard Time. The independent, low-cost source monitor runs every six hours, and the verified-listing + Major Radar freshness check runs daily at 06:00 IST. The default discovery budget is twelve queries per run, up to 24 page-scrape attempts and 10 LLM extraction attempts; a per-run queue cap is also applied. Unprocessed items stay in the persistent queue and are never discarded merely because a quota is reached. Source monitoring requires no additional paid API key.

## Run discovery manually

1. Open the repository's **Actions** tab.
2. Choose **Discover student opportunities** for search + queue processing, **Monitor official opportunity sources** for page checks, or **Refresh verified opportunity status** for the daily freshness check.
3. Select **Run workflow** on the `main` branch.
4. Read the run summary and inspect `data/discovered/run-log.json`, `monitor-log.json`, `queue.json` and `crawler-status.json`.

Required repository secrets:

- `TAVILY_API_KEY`
- `FIRECRAWL_API_KEY`
- At least one LLM key: `GROQ_API_KEY` or `OPENROUTER_API_KEY`

Optional repository secrets:

- `EXA_API_KEY` — secondary search provider.
- `OPENROUTER_API_KEY` — fallback LLM when Groq is configured.
- `GROQ_API_KEY` — preferred LLM when configured.

Optional repository variables:

- `GROQ_MODEL` — defaults to `openai/gpt-oss-120b`.
- `OPENROUTER_MODEL` — fallback model, defaults to `google/gemma-4-26b-a4b-it:free`.

See [docs/api-setup.md](docs/api-setup.md) for setup and [docs/review-workflow.md](docs/review-workflow.md) for publishing rules. Never commit real API keys, share them in Issues, or place them in browser-side JavaScript.

## Run the static website locally

The website has no build step:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

To run the discovery worker locally, copy `.env.example` to `.env`, add the required keys, and run:

```bash
python crawler/discover.py
```

The `.env` file is ignored by Git. Never commit it. The worker uses Python's standard library and requires Python 3.10 or newer.

## Project structure

```text
.
├── api/
│   └── opportunities.mjs
├── assets/
│   ├── brand/mark.svg
│   ├── css/
│   └── js/
├── crawler/
│   ├── discover.py
│   ├── monitor_sources.py
│   ├── refresh_status.py
│   ├── test_reliability.py
│   └── queries.json
├── data/
│   ├── sources.json
│   └── discovered/
│       ├── pending.json
│       ├── verified.json
│       ├── expired.json
│       ├── queue.json
│       ├── queue-history.json
│       ├── source-state.json
│       ├── monitor-log.json
│       ├── status-alerts.json
│       ├── crawler-status.json
│       └── run-log.json
├── docs/
│   ├── api-setup.md
│   ├── design-principles.md
│   └── review-workflow.md
├── sources/feeds.json
├── sources/monitor.json
├── crawler.html
├── .github/workflows/
│   ├── discover-opportunities.yml
│   ├── monitor-sources.yml
│   ├── refresh-opportunity-status.yml
│   ├── validate.yml
│   └── pages.yml
├── index.html
├── explore.html
├── opportunities.html
└── opportunity.html
```

## Deployment

The live production site is:

- https://studentbuilder.vercel.app/

The production deployment was built from the merged GitHub `main` branch and the primary Vercel domain was assigned to that deployment. The existing Vercel project is still not linked for automatic Git-triggered deployments, so future frontend or API code changes need a fresh Vercel deployment from `main`. The public opportunity data is fetched by `/api/opportunities` from the repository's verified JSON and cached briefly at the Vercel edge, so updating `verified.json` does not require rebuilding the static pages.

The Crawler Intelligence page is available at `/crawler.html`. It reads the latest committed public status snapshot; source checks and metrics appear after the GitHub Actions workers complete and commit their state.

A GitHub Pages Actions workflow is retained as an optional manual alternative at `.github/workflows/pages.yml`. It is intentionally not triggered on every push because Vercel is the production host. To use GitHub Pages instead, first enable Pages in repository Settings → Pages with **GitHub Actions** as the source, then run that workflow manually.

## Verification principles

- Never invent eligibility, stipend, deadline, location or application links.
- Unknown values remain unknown.
- Every public opportunity must link to its original organiser or official application page.
- A search result, publisher feed or third-party platform is a discovery signal, not proof that applications are open.
- Keep the original source URL and field-level evidence with each record.
- Record the LLM provider and model used for each extracted review lead.
- Respect robots.txt, site terms, rate limits, authentication boundaries and takedown requests.
- Do not bypass logins, paywalls, CAPTCHAs or other access controls.
- A crawler cannot guarantee complete internet coverage; dynamic sites, inaccessible pages, image-only notices and unregistered publishers may still be missed.
- Source monitoring is a change detector, not a completeness guarantee. First-time baseline scans and changed pages only create review leads.
- A page change or expired deadline temporarily removes an existing public listing until a human rechecks it; do not restore it without checking the current organiser page.

## Contributing

Use the Suggest a source page or open a GitHub issue. Include the official URL and a short reason the source is useful to students.

## License

Project code is released under the MIT License. Third-party names and marks remain the property of their respective owners.

