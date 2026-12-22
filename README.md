# StudentBuilder

**Find the openings that don't find you.**

StudentBuilder is an independent, official-source-first index for student opportunities: research programmes, institute internships, campus leadership, open source, hackathons, student benefits and scholarships.

## Foundation edition

This repository contains the editorial-style public frontend and a starter source watchlist. It is intentionally transparent about what is and is not live:

- The source directory links to official programme owners, institutes and established discovery platforms.
- The site does **not** claim that every listed programme is currently accepting applications.
- A programme page is not the same as an active opportunity listing.
- The Google Summer of Code 2027 signal on the homepage links to the official programme page and reflects the contributor application dates shown there when this edition was prepared.
- There is no automated crawler, login system or database connected yet. Those are planned engineering phases, not features to imply as already running.

## Pages

- index.html — editorial homepage
- explore.html — searchable, filterable source directory
- sources.html — source watchlist
- method.html — discovery and verification standard
- contribute.html — suggest a source through a pre-filled GitHub issue

## Run locally

This is a dependency-free static frontend.

    python -m http.server 8000

Open http://localhost:8000.

## Project structure

    .
    ├── index.html
    ├── explore.html
    ├── sources.html
    ├── method.html
    ├── contribute.html
    ├── assets/
    │   ├── css/site.css
    │   └── js/app.js
    └── data/sources.json


## Deployment

A static production snapshot has been deployed at:

- https://studentbuilder.vercel.app/

The Vercel deployment in this foundation release was created from a repository snapshot; it is not yet connected to GitHub for automatic Vercel redeploys. To enable that workflow, add the GitHub Login Connection in Vercel, then connect this repository in the project's Settings → Git.

A GitHub Pages Actions workflow is included at `.github/workflows/pages.yml`. To use it as an alternative, open repository Settings → Pages, set the build and deployment source to **GitHub Actions**, and run the workflow. GitHub may ask you to confirm Pages permissions once.


## API credentials and source feeds

- [Free API provider setup and GitHub Secrets instructions](docs/api-setup.md)
- [No-key RSS / Atom feeds](sources/feeds.json)
- [.env.example](.env.example)

Never commit real API keys. Add them under **Settings → Secrets and variables → Actions → Repository secrets**. These keys are not consumed by the current static frontend yet; the crawler worker and workflow must be implemented before they do anything.

## Next engineering milestones

1. Build a source registry in a database, with source owner, category, allowed crawl method, crawl interval and last checked timestamp.
2. Implement discovery adapters (official feeds, sitemaps, search APIs and user-submitted sources).
3. Add a polite crawler with robots.txt checks, rate limits, content hashes and crawl logs.
4. Extract structured opportunity records with field-level evidence and original source URLs.
5. Add duplicate resolution, stale-date detection and human review states.
6. Publish verified records and retain an audit trail for changes.

## Verification principles

- Never invent eligibility, stipend, deadline, location or application links.
- Unknown values remain unknown.
- Every public opportunity must link to its original organiser or official application page.
- Distinguish official programme pages from third-party discovery platforms.
- Respect robots.txt, terms of use, rate limits, authentication boundaries and takedown requests.
- A crawler cannot guarantee complete internet coverage.

## Contributing

Use the Suggest a source page or open a GitHub issue. Include the official URL and a short reason the source is useful to students.

## License

Project code is released under the MIT License. Third-party names and marks remain the property of their respective owners.
