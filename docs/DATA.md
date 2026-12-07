# Milo - Data note

Checked 6 December 2026. Live numbers are always on the `/data` page.

- Startups: 27, one row each in `api/seed/startups.json`, each with a `source_url` for founder facts.
- Boards: 29 (Mindtickle is on Lever + SmartRecruiters).
- Active India/remote jobs: 714. Lever 281, SmartRecruiters 216, Greenhouse 132, Ashby 52, Workday 33. The Workable fetcher exists but no seed board uses it.
- Filters: India or remote only, test postings dropped. Stale jobs are marked inactive on each ingest.
- MX audit: 24/24 domains resolve. One published hiring inbox found: `careers@freshworks.com`.
- SMTP RCPT probing trialed 2026-12-07: Google/Outlook hosts accept-then-filter (250 for a known-bogus address), so per-address confirmation needs a paid verifier (~$10-15 per 1,000) or a real reply. Cost of the implemented path: 0 per 1,000 founders.
- No mock rows in the product database. The only fixtures are the candidate profile and resume PDF under `web/e2e/fixtures` and API unit inputs under `api/tests`.
