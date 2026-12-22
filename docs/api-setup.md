# API setup for StudentBuilder

StudentBuilder uses search providers to discover candidate pages, a page-reading service to extract source text, and an LLM to structure facts. Keys are only used server-side by GitHub Actions and the Python worker; they are never included in the public frontend.

## Integrated services

| Purpose | Provider | GitHub Actions secret | How StudentBuilder uses it |
|---|---|---|---|
| Primary web search | Tavily | `TAVILY_API_KEY` | Finds candidate student-opportunity pages from configured search queries. |
| Secondary web search | Exa | `EXA_API_KEY` | Adds a second independent set of search results. Optional. |
| Page extraction | Firecrawl | `FIRECRAWL_API_KEY` | Retrieves readable Markdown from candidate pages. |
| Primary LLM | Groq GPT-OSS 120B | `GROQ_API_KEY` | Extracts opportunity fields using strict JSON Schema output. |
| LLM fallback | OpenRouter | `OPENROUTER_API_KEY` | Used when Groq is not configured or a Groq extraction request fails. |

### Groq model configuration

The default model is `openai/gpt-oss-120b`. Groq currently documents support for strict JSON Schema outputs on this model. The worker sends the scraped page to Groq, asks for explicitly stated fields and evidence quotations, then independently checks that each returned quotation appears in the page text.

- Groq API keys: https://console.groq.com/keys
- GPT-OSS 120B model details: https://console.groq.com/docs/model/openai/gpt-oss-120b
- Structured Outputs documentation: https://console.groq.com/docs/structured-outputs
- Rate limits: https://console.groq.com/docs/rate-limits
- API reference: https://console.groq.com/docs/api-reference

Groq's published free-plan limit table currently lists GPT-OSS 120B at 10 requests/minute, 100 requests/day, 8,000 tokens/minute and 200,000 tokens/day. These are provider-side limits and may change; the exact values for this organisation are shown in the Groq console. The crawler therefore defaults to only two AI extraction attempts per daily run and spaces them out. Do not upgrade or enable paid spend just to run this prototype.

### OpenRouter fallback

OpenRouter is retained as a backup, not called in parallel with Groq when Groq succeeds.

- API keys: https://openrouter.ai/settings/keys
- Free models: https://openrouter.ai/collections/free-models
- API docs: https://openrouter.ai/docs/

The default fallback identifier is `openrouter/free`. OpenRouter free-model availability and request limits vary by model and account. Check your current dashboard before depending on the fallback.

## Save the keys in GitHub

Repository: https://github.com/Ambkeshwargupta/Studentbuilder

1. Open **Settings → Secrets and variables → Actions**.
2. Under **Repository secrets**, choose **New repository secret**.
3. Add these exact names:

   - `TAVILY_API_KEY`
   - `FIRECRAWL_API_KEY`
   - `GROQ_API_KEY`
   - `OPENROUTER_API_KEY` (recommended fallback)
   - `EXA_API_KEY` (optional secondary search)

4. Paste each provider key into its Value field and save.

At least one LLM key is required: `GROQ_API_KEY` or `OPENROUTER_API_KEY`. If both exist, Groq is attempted first and OpenRouter is used as fallback. The repository tools cannot reveal secret values, so verify the exact names yourself in GitHub. Never paste key values into code, README, Issues, pull requests, screenshots or chat.

## Optional model variables

Under **Settings → Secrets and variables → Actions → Variables**, you can add:

- `GROQ_MODEL` — defaults to `openai/gpt-oss-120b`. Do not change it unless the new model supports the worker's schema format.
- `OPENROUTER_MODEL` — defaults to `openrouter/free`.

## Local development

Copy `.env.example` to `.env` in the repository root. Add the keys locally, then run:

```bash
python crawler/discover.py
```

The `.env` file is ignored by Git. Never commit it. The worker uses Python's standard library and requires Python 3.10 or newer.

## What the workflow does

- Runs once daily at 08:47 India Standard Time, and can also be started manually.
- Runs up to six search query calls per configured search provider.
- Attempts no more than eight Firecrawl page scrapes and two LLM extractions per run by default.
- Reads the RSS/Atom URLs listed in `sources/feeds.json`.
- Checks robots.txt before reading feeds and scraping candidate pages; skips a page when disallowed or when the policy cannot be checked.
- Skips PDF pages in this first implementation to keep parsing costs predictable.
- Uses Groq GPT-OSS 120B first when `GROQ_API_KEY` is present; falls back to OpenRouter if Groq is unavailable or rejects the request.
- Adds `llm_provider` and `llm_model` to each review lead for model-use traceability.
- Stores unreviewed discoveries in `data/discovered/pending.json`.
- Stores run metrics and errors in `data/discovered/run-log.json`.
- Never exposes API keys in logs or frontend code.

To start a run, go to **Actions → Discover student opportunities → Run workflow**. The workflow summary and `run-log.json` contain the actual provider outcomes. A successful key setup cannot be inferred from the public website; a successful Actions run is the integration test.

## Review before publication

AI discoveries are not automatically published. Inspect the original organiser's source, confirm eligibility and dates for the current cycle, verify the application link, then follow [docs/review-workflow.md](review-workflow.md). Only records manually moved to `data/discovered/verified.json` with `status: verified` and `application_status: open` or `upcoming` are displayed on `opportunities.html`.

## Important hosting distinction

GitHub Actions secrets are available to the workflow because it explicitly maps them into its environment. They are not automatically sent to Vercel and cannot be accessed by browser-side JavaScript. The Vercel project is deployed from repository snapshots and is not connected to GitHub auto-deploys. The public Vercel Function has no provider key; it only reads the public, human-verified JSON file.

## Other services not required for this milestone

- Jina Reader: basic reader use does not require an API key; it is not needed in the current worker.
- data.gov.in: useful for selected government datasets, but not a general internship or campus-ambassador search API.
- Cloudflare: not required for this GitHub Actions-based first release.
