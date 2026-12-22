# Reviewing discovery leads

The scheduled worker only writes to **data/discovered/pending.json**. It never publishes a lead as verified and never decides that applications are open.

## Run the worker manually

1. Open the repository's **Actions** tab.
2. Select **Discover student opportunities**.
3. Select **Run workflow** on the main branch.
4. Open the run and inspect its summary. API failures and skipped pages are recorded in **data/discovered/run-log.json**.

The workflow also runs once per day at 08:47 India Standard Time. Search and extraction volumes are capped in the workflow to protect free-tier credits.

## Review a lead

For each record in pending.json:

1. Open source_url and identify who owns the announcement. A search result or third-party listing is a lead, not the authority.
2. Find the organiser's original programme or application page. If the record only links to a repost or aggregator, do not publish it yet.
3. Check the current cycle, eligibility, student year, discipline, location, mode, support/stipend, opening date and deadline against the original page.
4. Check that the application link belongs to the organiser or its named application platform.
5. Check the evidence quotes. The crawler tests that each quote appears in the scraped page, but a human still needs to confirm it supports the specific field.
6. If a date or eligibility cannot be confirmed, leave it null. Never fill a blank using a previous year's rules.

## Publish only after human review

Move the reviewed record from pending.json into verified.json, then set:

- status: verified
- application_status: open, upcoming, or closed
- verified_at: ISO 8601 date/time in UTC
- verified_by: reviewer GitHub username
- last_checked_at: the date/time the official source was checked

Keep source_url, the supporting evidence, the original application URL, and the llm_provider / llm_model audit fields. Those fields identify which model produced the draft; they do not prove the extracted facts are correct. Add a record to expired.json when a cycle closes or is superseded, and remove it from the public verified list.

The public opportunities.html page reads only verified.json records with status=verified and application_status=open or upcoming. Pending AI discoveries are not shown as live opportunities.

## Cost, access and safety controls

- The scheduled job performs at most six queries per provider, eight Firecrawl page scrapes and two AI extraction attempts per run by default.
- PDFs are skipped in this starter worker to avoid unexpected per-page parsing credits.
- The worker checks each page's robots.txt; it skips a page if access rules disallow crawling or the robots policy cannot be read.
- It does not log or store API keys.
- Do not add provider keys to frontend code, commits, issues or this document.
- Do not attempt to bypass login, paywalls, CAPTCHAs, rate limits or access controls.
