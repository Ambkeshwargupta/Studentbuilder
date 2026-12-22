# API setup for StudentBuilder

The four provider API keys are read only by GitHub Actions and the server-side Python worker; they are never put into the static website. The public `/api/opportunities` Vercel Function has no provider key: it reads only the public repository's human-verified JSON file and filters out pending/unverified records.

## Integrated services

| Purpose | Provider | GitHub Actions secret | How StudentBuilder uses it |
|---|---|---|---|
| Primary web search | Tavily | `TAVILY_API_KEY` | Finds candidate student-opportunity pages from the configured search queries. |
| Secondary web search | Exa | `EXA_API_KEY` | Adds a second independent set of search results and improves discovery coverage. |
| Page extraction | Firecrawl | `FIRECRAWL_API_KEY` | Retrieves readable Markdown from candidate pages. |
| Structured fact extraction | OpenRouter | `OPENROUTER_API_KEY` | Extracts opportunity fields and supporting text quotes. |

Official dashboards and documentation:

- Tavily dashboard: https://app.tavily.com/ — https://docs.tavily.com/
- Exa dashboard: https://dashboard.exa.ai/ — https://docs.exa.ai/
- Firecrawl dashboard: https://www.firecrawl.dev/app — https://docs.firecrawl.dev/
- OpenRouter API keys: https://openrouter.ai/settings/keys — https://openrouter.ai/docs/

Pricing and free allowances can change. Check each provider's dashboard before running large jobs. StudentBuilder is configured with low daily limits; do not add a payment card or enable automatic top-ups solely for this prototype.

## Save the keys in GitHub

Repository: https://github.com/Ambkeshwargupta/Studentbuilder

1. Open **Settings → Secrets and variables → Actions**.
2. Under **Repository secrets**, choose **New repository secret**.
3. Add these exact names, one by one:

   - `TAVILY_API_KEY`
   - `EXA_API_KEY`
   - `FIRECRAWL_API_KEY`
   - `OPENROUTER_API_KEY`

4. Paste each provider key into its Value field and save.

Do not paste key values into the code, README, Issues, pull requests, screenshots or chat. The application cannot read or display saved secret values, so use the exact spellings above.

## Optional OpenRouter model selection

The workflow defaults to `openrouter/free`. To choose a specific model:

1. Open **Settings → Secrets and variables → Actions → Variables**.
2. Create a repository variable named `OPENROUTER_MODEL`.
3. Set its value to a model identifier available to your OpenRouter account. Prefer a free model that supports JSON / structured output.

The worker retries with JSON mode only when the provider reports a structured-output compatibility issue. Other errors such as invalid credentials, exhausted credits or rate limits are recorded as failed extraction attempts.

## Local development

Copy `.env.example` to `.env` in the repository root. Fill the four API keys locally, then run:

```bash
python crawler/discover.py
```

The `.env` file is ignored by Git. Never commit it. The worker uses Python's standard library and requires Python 3.10 or newer.

## What the workflow does

- Runs once daily at 08:47 India Standard Time, and can also be started manually.
- Runs up to six query calls per configured provider.
- Attempts no more than eight Firecrawl page scrapes and eight OpenRouter extractions per run.
- Reads the RSS/Atom URLs listed in `sources/feeds.json`.
- Checks robots.txt before reading feeds and scraping candidate pages; skips a page when disallowed or when the policy cannot be checked.
- Skips PDF pages in this first implementation to keep parsing costs predictable.
- Stores unreviewed discoveries in `data/discovered/pending.json`.
- Stores run metrics and errors in `data/discovered/run-log.json`.
- Never exposes API keys in logs or frontend code.

To start a run, go to **Actions → Discover student opportunities → Run workflow**. The workflow should show a summary with searches, pages, extraction attempts and new review leads. The existence of a secret in GitHub cannot be confirmed by the static website; a successful Actions run is the actual integration test.

## Review before publication

AI discoveries are not automatically published. Inspect the original organiser's source, confirm eligibility and dates for the current cycle, verify the application link, then follow [docs/review-workflow.md](review-workflow.md). Only records manually moved to `data/discovered/verified.json` with `status: verified` and `application_status: open` or `upcoming` are displayed on `opportunities.html`.

## Important hosting distinction

GitHub Actions secrets are available to this workflow because it explicitly maps them into its environment. They are not automatically sent to Vercel and cannot be accessed by browser-side JavaScript. The current Vercel deployment is a static snapshot and is not connected to GitHub auto-deploys. A future server-side backend hosted elsewhere needs its own server-side environment variables.

## Optional services not required for this milestone

- Jina Reader: basic reader use does not require an API key; it is not needed in the current worker.
- data.gov.in: useful for selected government datasets, but not a general internship or campus-ambassador search API.
- Cloudflare: not required for this GitHub Actions-based first release.
