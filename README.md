# StudentBuilder

**Find the openings that don't find you.**

StudentBuilder is an independent, official-source-first student opportunity index covering institute research, internships, student leadership, open source, hackathons, student benefits and scholarships.

## What is live in this repository

- An editorial-style static website with a source map and an opportunity listings page.
- A scheduled discovery worker using Tavily and Exa for web discovery, Firecrawl for page extraction, Groq GPT-OSS 120B for structured fact extraction, and OpenRouter as an LLM fallback.
- RSS/Atom feed ingestion from the publisher feeds in `sources/feeds.json`.
- A human-review queue in `data/discovered/pending.json`.
- A public opportunity page backed by a same-origin Vercel Function at `/api/opportunities`; the endpoint reads **only** `data/discovered/verified.json` and filters to human-verified open/upcoming records.
- A daily GitHub Actions workflow and a manual workflow trigger.

The worker creates **review leads**, not verified listings. It does not decide that an application is open, and it never publishes AI-extracted records to the public verified list. A person must inspect the original organiser page and move a record into the verified file under the rules in [docs/review-workflow.md](docs/review-workflow.md).

## Pages

- `index.html` — homepage and quick search
- `explore.html` — source map and publisher directory
- `opportunities.html` — human-reviewed, current opportunity listings
- `sources.html` — source watchlist
- `method.html` — discovery and verification standard
- `contribute.html` — suggest a source through a pre-filled GitHub issue

## Discovery pipeline

1. Search the configured opportunity queries through Tavily and Exa.
2. Read the configured RSS/Atom feeds as additional discovery signals.
3. Normalize and deduplicate candidate URLs.
4. Check `robots.txt` and skip pages when disallowed or when access rules cannot be checked.
5. Scrape a small number of candidate pages through Firecrawl.
6. Ask Groq GPT-OSS 120B to extract explicit facts and supporting quotes. If Groq is unavailable or rejects the request, OpenRouter is tried as the fallback when its key is configured.
7. Validate evidence quotes against the scraped text and keep all new records in `pending.json`.
8. A human checks the original organiser source before publication.

The starter job is intentionally capped at six queries per provider, eight page-scrape attempts and **two AI extraction attempts** per daily run. The two-extraction cap keeps the starter Groq configuration conservative under free-plan token limits. PDFs are skipped to avoid unexpected per-page parsing credits. The schedule is once daily at 08:47 India Standard Time; the workflow can also be started manually from GitHub Actions.

## Run discovery manually

1. Open the repository's **Actions** tab.
2. Choose **Discover student opportunities**.
3. Select **Run workflow** on the `main` branch.
4. Read the job summary and inspect `data/discovered/run-log.json`.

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
- `OPENROUTER_MODEL` — fallback model, defaults to `openrouter/free`.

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
│   └── queries.json
├── data/
│   ├── sources.json
│   └── discovered/
│       ├── pending.json
│       ├── verified.json
│       ├── expired.json
│       └── run-log.json
├── docs/
│   ├── api-setup.md
│   ├── design-principles.md
│   └── review-workflow.md
├── sources/feeds.json
├── .github/workflows/
│   ├── discover-opportunities.yml
│   └── pages.yml
├── index.html
├── explore.html
└── opportunities.html
```

## Deployment

A static production snapshot has been deployed at:

- https://studentbuilder.vercel.app/

The Vercel project in this release is deployed from repository snapshots and is not yet connected to GitHub for automatic Vercel redeploys. New website-code commits therefore do **not** automatically update the Vercel site; deploy a fresh snapshot after frontend or API changes. The public opportunity data is fetched by `/api/opportunities` from the repository's verified JSON and is cached briefly at the Vercel edge, so editing `verified.json` does not require rebuilding the static pages.

A GitHub Pages Actions workflow is also included at `.github/workflows/pages.yml`. To use it instead, open repository Settings → Pages and set the build and deployment source to **GitHub Actions**. Note that GitHub Pages deployment via the separate workflow is not automatic until Pages has been enabled.

## Verification principles

- Never invent eligibility, stipend, deadline, location or application links.
- Unknown values remain unknown.
- Every public opportunity must link to its original organiser or official application page.
- A search result, publisher feed or third-party platform is a discovery signal, not proof that applications are open.
- Keep the original source URL and field-level evidence with each record.
- Record the LLM provider and model used for each extracted review lead.
- Respect robots.txt, site terms, rate limits, authentication boundaries and takedown requests.
- Do not bypass logins, paywalls, CAPTCHAs or other access controls.
- A crawler cannot guarantee complete internet coverage.

## Contributing

Use the Suggest a source page or open a GitHub issue. Include the official URL and a short reason the source is useful to students.

## License

Project code is released under the MIT License. Third-party names and marks remain the property of their respective owners.
