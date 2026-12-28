# Reviewing discovery leads

Discovery and source-monitoring workers write candidates to **data/discovered/queue.json** and **data/discovered/pending.json**. AI extraction is not publication approval. A record remains a review lead until the exact current programme cycle, organiser authority, eligibility, current application state and application link are supported by the original source. Verified records can be placed on a temporary public hold when a monitored source changes or a deadline/freshness check requires human attention.

## Run the worker manually

1. Open the repository's **Actions** tab.
2. Select **Discover student opportunities** for search and queue processing, **Monitor official opportunity sources** for source changes, or **Refresh verified opportunity status** for the daily freshness check.
3. Select **Run workflow** on the main branch.
4. Inspect the summary and the relevant files: **queue.json**, **pending.json**, **run-log.json**, **monitor-log.json**, **crawler-status.json** and **status-alerts.json**.

Search runs twice daily at 08:47 and 20:47 IST. The lightweight source monitor runs every six hours. The verified-listing and Major Opportunity Radar deadline freshness check runs daily at 06:00 IST. The Crawler Intelligence dashboard is available at **crawler.html**. Discovery now rotates through India and international query groups and covers internships, research, leadership, open source, events, hackathons, competitions, scholarships, fellowships, conferences, benefits, startup roles and volunteering.

## Review a lead

For each record in pending.json, including records labelled as initial source scans or page-update reviews:

1. Open source_url and identify who owns the announcement. A search result or third-party listing is a lead, not the authority.
2. Find the organiser's original programme or application page. If the record only links to a repost or aggregator, do not publish it yet.
3. Check the current cycle, eligibility, student year, discipline, location, mode, support/stipend, opening date and deadline against the original page.
4. Check that the application link belongs to the organiser or its named application platform.
5. Check the evidence quotes. The crawler tests that each quote appears in the scraped page, but a human still needs to confirm it supports the specific field.
6. If a date or eligibility cannot be confirmed, leave it null. Never fill a blank using a previous year's rules.
7. For an initial source scan, confirm that the page contains a concrete current opportunity rather than a general programme description. For a page-update review, compare the new cycle with the previous record and check whether the programme was extended, replaced, closed or materially changed.

## Publish only after human review

Move the reviewed record from pending.json into verified.json, then set:

- status: verified
- application_status: open, upcoming, or closed
- verified_at: ISO 8601 date/time in UTC
- verified_by: reviewer GitHub username
- last_checked_at: the date/time the official source was checked

Keep source_url, the supporting evidence, the original application URL, and the llm_provider / llm_model audit fields. Those fields identify which model produced the draft; they do not prove the extracted facts are correct. Preserve source update fields such as source_id, current_change_hash and supersedes_verified_id when relevant. Add a record to expired.json when a cycle closes or is superseded, and remove it from the public verified list.

When you re-verify a held listing, update its current deadline/details, set application_status back to open or upcoming only when the organiser confirms this, and update last_checked_at plus verified_at as appropriate. A held listing remains hidden until this explicit human action is made.

The public opportunities.html page reads only verified.json records with status=verified and application_status=open or upcoming. Pending AI discoveries are not shown as live opportunities. The Major Opportunity Radar's exact numeric deadlines are reconciled daily against India-local date; a passed deadline is labelled closed pending organiser re-check, and an extension must be explicitly confirmed before restoring it.

## Cost, access and safety controls

- The scheduled discovery job requests at most 12 search queries, 24 Firecrawl page scrapes and 10 AI extractions per run by default. The queue remains durable; per-run limits are caps, not deletion rules.
- PDFs are skipped in this starter worker to avoid unexpected per-page parsing credits.
- The worker checks each page's robots.txt; it skips a page if access rules disallow crawling or the robots policy cannot be read.
- It does not log or store API keys.
- Do not add provider keys to frontend code, commits, issues or this document.
- Do not attempt to bypass login, paywalls, CAPTCHAs, rate limits or access controls.
