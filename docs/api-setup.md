# API setup for StudentBuilder

This document explains which keys are useful for the first discovery-engine milestone and where to store them.

> **Important:** the current deployed site is still a static frontend. These credentials will not make crawling work by themselves. They become active only after the backend / scheduled crawler is added and configured to read them. Do not put secret values in source files, issues, README files, screenshots or chat.

## The no-cost starter stack

Start with only these three services. Avoid creating accounts for every provider at once.

| Purpose | Provider | Environment variable | Current free allowance / notes |
|---|---|---|---|
| Discover candidate pages on the web | Tavily Search API | `TAVILY_API_KEY` | 1,000 API credits each month on the free Researcher tier; no card required. |
| Fetch and crawl pages | Firecrawl | `FIRECRAWL_API_KEY` | 1,000 credits each month on the free tier; no card required. One basic scrape is generally one credit; crawl / map / search have their own credit rules. |
| Extract structured facts from pages | OpenRouter | `OPENROUTER_API_KEY` | Free model routing is available, but the free tier is rate-limited (currently 50 requests/day). Use only for low-volume testing and confirm the chosen model supports structured output. |

Official signup and documentation:

- Tavily dashboard: https://app.tavily.com/
- Tavily pricing: https://www.tavily.com/pricing
- Tavily API docs: https://docs.tavily.com/
- Firecrawl dashboard: https://www.firecrawl.dev/app
- Firecrawl pricing: https://www.firecrawl.dev/pricing
- Firecrawl API docs: https://docs.firecrawl.dev/
- OpenRouter API keys: https://openrouter.ai/settings/keys
- OpenRouter free model router: https://openrouter.ai/openrouter/free
- OpenRouter pricing: https://openrouter.ai/pricing

## Optional providers (do not sign up unless needed)

| Purpose | Provider | Environment variable | Notes |
|---|---|---|---|
| Secondary web search | Exa | `EXA_API_KEY` | Free Starter tier currently lists $10 monthly credits and says no payment method is required. Use it as an optional fallback, not a second mandatory search provider. |
| Read a webpage as clean text | Jina Reader | No key needed for basic reading | Prefix a URL with `https://r.jina.ai/`. Example: `https://r.jina.ai/https://example.org/announcement`. Respect its published rate limits. |
| GitHub public data | GitHub REST API | No token needed initially | Public unauthenticated requests are rate-limited to 60/hour per IP. A token can raise the general authenticated limit, but the crawler does not need one for its first source-monitoring pass. |
| Indian open government datasets | data.gov.in | `DATA_GOV_IN_API_KEY` | Optional only. This is a dataset API, not a general internship / ambassador-program API. |

Optional provider links:

- Exa dashboard: https://dashboard.exa.ai/
- Exa pricing: https://exa.ai/pricing/
- Exa docs: https://docs.exa.ai/
- Jina Reader: https://jina.ai/reader/
- GitHub REST rate limits: https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api
- data.gov.in API help: https://data.gov.in/help
- data.gov.in API documentation: https://data.gov.in/ogpl_api/api-doc.html

## Free sources that do not need API keys

RSS / Atom feeds and public sitemaps are important because they let StudentBuilder monitor first-party announcements without paying a search provider for every check.

Starter feeds:

| Publisher | Feed URL |
|---|---|
| Google Developers Blog | https://developers.googleblog.com/feeds/posts/default?alt=rss |
| AWS News Blog | https://aws.amazon.com/blogs/aws/feed/ |
| AWS What's New | https://aws.amazon.com/about-aws/whats-new/recent/feed/ |
| GitHub Blog | https://github.blog/feed/ |

Treat feeds as discovery signals. A blog post about a product update is not automatically a student opportunity. Every opportunity record still needs an official programme or application page.

Also monitor official programme pages and sitemaps for IITs, NITs, IISc, Microsoft, Google, AWS, GitHub, NVIDIA, IBM, and relevant university research offices. There is no single public API that contains every campus ambassador programme or institute internship.

## Where to save keys in GitHub

For this repository:

1. Open https://github.com/Ambkeshwargupta/Studentbuilder
2. Select **Settings**.
3. In the left sidebar, open **Secrets and variables → Actions**.
4. Under **Repository secrets**, select **New repository secret**.
5. Add each name below and paste its key in the Value field.
6. Save each secret.

Add only the three starter keys initially:

- Name: `TAVILY_API_KEY` — Value: your Tavily key
- Name: `FIRECRAWL_API_KEY` — Value: your Firecrawl key
- Name: `OPENROUTER_API_KEY` — Value: your OpenRouter key

Optional later:

- `EXA_API_KEY`
- `DATA_GOV_IN_API_KEY`

Do not create a `JINA_API_KEY` for the basic Reader URL method. Do not create a `GITHUB_TOKEN` for the first public-data prototype.

## Where to put keys for local development

1. Copy `.env.example` to a new file named `.env` in the project root.
2. Paste the real values into `.env`.
3. Keep `.env` on your own computer only. It is excluded by `.gitignore`.
4. Never commit it or paste it into a GitHub issue.

Example:

```dotenv
TAVILY_API_KEY=put_your_real_key_here
FIRECRAWL_API_KEY=put_your_real_key_here
OPENROUTER_API_KEY=put_your_real_key_here
EXA_API_KEY=
DATA_GOV_IN_API_KEY=
```

## Very important deployment distinction

GitHub Repository Secrets are available to GitHub Actions workflows that explicitly reference them. They are **not automatically sent to Vercel**, and they are not accessible to browser-side JavaScript.

When a server-side crawler is later hosted on Vercel or another backend, add its secrets through that host's server-side environment-variable settings as well. Never expose a provider key in a `NEXT_PUBLIC_*` variable or frontend code.

## Cost safety

- Use provider free tiers only; do not add a card or enable automatic top-ups just to get started.
- Check each provider dashboard for remaining credits and usage limits.
- Set crawl frequency conservatively (for example, once daily per source to start).
- Cache page contents and use content hashes so unchanged pages are not repeatedly scraped.
- Use search APIs to discover URLs, then crawl only relevant candidate pages.
- Do not bypass logins, paywalls, CAPTCHAs, robots.txt or website access controls.
- A crawler cannot guarantee it has found every opportunity on the internet.

## Current implementation status

The Foundation Edition currently has the static source directory and frontend. The API credentials are **not yet consumed by application code**. The next engineering milestone is to implement a server-side discovery worker and a scheduled GitHub Actions workflow that reads these repository secrets.
