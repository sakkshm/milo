# Milo - Methodology

Cold-emailing tool for Indian startup jobs. Built for the Proofr founding-engineer assignment (brief: `docs/ASSIGNMENT.md`, due 7 December 2026, 6 PM IST). This file follows the nine headings from the brief, in order, with real numbers from the build.

## 1. Approach

The problem as I understood it: a candidate wants to reach founders at startups they would actually want to work at, with a short email that is true. The reference tool (Mapped) does this for investment banking; mine does it for Indian startups, backed by a self-sourced database of companies with live jobs.

What I built: the user adds a resume (PDF parsed in the browser, or pasted text), gets a ranked list of 27 real startups with live open roles and the founder to write to, opens a dossier, reviews a short grounded email, sends it to themselves for testing, and tracks follow-ups. Six routes: `/`, `/matches`, `/startup/:id`, `/compose/:id`, `/tracker`, `/data`.

How I got from the minimal brief to the product: I treated `docs/ASSIGNMENT.md` as the source of truth and built phase by phase (scaffold, real data, API, core UI, compose/tracker/data, tests/docs), each phase ending in an executable check. The two decisions that shaped everything: no LLM API (deterministic scoring and slot-filled email, so every claim in an email is traceable to a verified fact), and no mock data (every startup row has a live ATS board behind it).

## 2. Data sourcing

24 Indian startups, one row each, curated by hand in `api/seed/startups.json`. I chose startups I would want to work at: strong engineering cultures, live hiring, spread across Fintech, SaaS, AI/Infra, and Consumer, across Bengaluru, Delhi NCR, Mumbai, Pune, Chennai, and Hyderabad. Each row carries a `source_url` for the founder facts (company pages, Wikipedia). Empty string where a fact is not sourced; no invented founder bios.

Jobs come from official public ATS JSON endpoints, fetched at ingest time:

| Provider | Boards | Active India/remote jobs |
| --- | --- | --- |
| Lever | 5 | 281 |
| SmartRecruiters | 9 | 216 |
| Greenhouse | 9 | 132 |
| Ashby | 4 | 52 |
| Workday | 1 | 33 |
| Workable | 0 (fetcher written, no board selected) | 0 |
| Total | 29 boards across 27 startups | 714 |

Normalisation: job id is `sha1(startup + external id)`, level from title keywords, workplace remote/hybrid/onsite, city mapped to Indian metros, only India or remote locations kept, test postings dropped. Tech tokens matched against a fixed 80-term list. Ingest upserts, marks stale jobs inactive only when every board for a startup fetched cleanly (a failed board must never wipe live jobs), and records `last_verified` per board. Mindtickle appears on two providers (Lever + SmartRecruiters). YC's job board was cut: Algolia-backed with no stable public endpoint, too fragile to ship before review.

## 3. Email-finding method

Implemented path (runs at ingest/verify time, results shown on the `/data` page):

1. Pattern guess from the domain (`first@domain`), shown as a guess, never used as a recipient.
2. Real MX lookup with `dnspython` at verify time; result, host, and timestamp stored. Current state: 24/24 domains MX ok.
3. Scan of the company's public `/careers` and `/contact` pages for a published `jobs@`, `careers@`, `founders@`, or `hello@` inbox. Current state: one published inbox found (`careers@freshworks.com`).

Trialed, not shipped: SMTP RCPT TO probing. Port 25 egress works, and on 2026-12-07 I probed a known-bogus address on a Google-hosted domain (freshworks.com via aspmx.l.google.com) and an Outlook-hosted one (zeta.tech). Both answered 250 and would filter later, so the probe carries no per-address signal on exactly the hosts our sample uses. Shipping it would add latency and failure modes for zero information, so it stays out; the code path is one socket script away if a future sample uses strict-reject hosts.

Cost per 1,000 founders: 0 for the implemented path (DNS lookups and public page fetches). A paid verifier (e.g. MillionVerifier-style, roughly $10-15 per 1,000) remains optional and is not part of this build. The submitted build never sends to a founder at all: Gmail/Outlook compose links always address the user's own email with `[TEST TO: founder at startup]` in the subject.

## 4. Matching and personalisation

Matching is arithmetic, no embeddings. Score out of 100: stack 30 (10 per matched skill, capped), sector 30 exact / 15 adjacent (adjacency map: fintech-saas-consumer-ai/infra), hiring 20 (2+ level-fitting roles) / 12 (any fit) / 0, city 10 (or remote/hybrid fallback), stage 10 (or 5). Every point ships with a reason string shown as a chip. Levels admitted depend on experience: intern sees intern/fresher, fresher 0-1y sees intern/fresher/early, 1-3y fresher/early, 3+y early/senior.

Personalisation is slot filling, not generation. Subject: `Quick note on the {role} role at {startup}`. Body: greeting with founder first name, a line built from the user's degree/company/links, one connection line tying a user skill to the role or stack, a 10-minute-chat ask, sign-off. Tones (direct/warm/formal) change phrasing only, never facts.

Grounding linter (`POST /api/drafts/validate`): every capitalised word, number, and tech term in the body must appear in the union of user facts and startup facts; unknown tokens block with names. A spam-phrase list (`synergy`, `rockstar`, `kindly revert`, ...) blocks separately. Word count target 65-110. Follow-up 1 sets next follow-up at day 4, follow-up 2 at day 9.

## 5. Tools and AI used

Built with OpenCode (Muse Spark 1.3 Contributor) as the coding agent, phase by phase, with Playwright MCP browser checks after each phase. No LLM API, no embeddings, no paid service anywhere in the product or its pipeline. Free tools: `pdfjs-dist` (in-browser resume parsing), `dnspython` (MX), `reportlab` (generates the Playwright PDF fixture from known text), Playwright (6 e2e specs against the Docker stack). The AI wrote the code; the data was curated and verified by hand.

## 6. Tech stack and architecture

Postgres 16, FastAPI + SQLAlchemy + psycopg, React + Vite + TypeScript, nginx (serves the build, proxies `/api`), Docker Compose (`db`, `api`, `ingest`/`verify` one-shots, `web`). `GET /api/health` does `SELECT 1`. The API is pure functions where it matters: `scoring.py` and `compose.py` take dicts, touch no DB, and are unit-tested without a database. The frontend keeps the profile id and profile in `localStorage`; there are no accounts. Chose this stack because it is boring, cheap, and runs with one command: `docker compose up --build -d`, open `localhost:8080`.

## 7. Costs

To run: 0. Local Docker on any machine; no API keys, no paid tiers, no outbound email. At scale: one small VPS and managed Postgres, roughly $10-25/month for thousands of users; ATS polling is a few hundred lightweight JSON requests per sync. Email verification at 1,000-founder scale stays 0 on the implemented path; add ~$10-15 per 1,000 only if a paid SMTP verifier is ever wanted. Real outbound sending (not in this build) would be the first real cost line.

## 8. Limitations and trade-offs

- 27 startups, not hundreds. Every row has live jobs; the sample is small and real.
- Founder data is curated, not scraped from LinkedIn; some fields are empty strings.
- No LLM: emails are deterministic and grounded, but less varied than model-written ones.
- SMTP RCPT verification not shippable on this sample (hosts accept-then-filter); MX + published inbox only, probe evidence in methodology.
- No real email leaves the product; test send opens Gmail/Outlook addressed to the user.
- No passwords. Login is email-identified only: entering an email loads or creates that profile. Anyone with the email can claim it. This is a single-user assignment build, not an account system, so there is nothing to steal except your own drafts.
- Live boards can change or rate-limit; the data page shows the truth when they do.
- Cut for time, in order: hosted deploy, data-page charts, tone variants beyond the three phrasings, extra keyboard polish, follow-up 2 automation beyond the tab. Never cut: core flow, grounding, test-only send, real data, Playwright coverage.

## 9. Beyond the product

To beat the reference: learn from replies (which connection lines get answers, per sector), draft variants A/B on subject lines, auto-suggest the next startup when a thread goes cold, and team mode (a hiring manager sees the whole pipeline). To scale: nightly ingest as a cron job with per-board backoff, a job-change feed (new matching roles ping the user), and Postgres full-text search over roles instead of client-side filtering. As product owner I would keep the grounding guarantee as the brand: every sentence in every email traces to a fact the user could defend on a call. That is the feature a generic AI writer cannot copy without the database underneath.
