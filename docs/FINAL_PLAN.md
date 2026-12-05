# Milo - Final Build Plan

Deadline: Monday, 7 December 2026, 6:00 PM IST.
Source of truth: `docs/ASSIGNMENT.md`. `docs/PLAN.md` is the feature menu. Where the two conflict, the assignment wins.
Product reference: GullyHire (flow and information density, not code or copy).

## 1. What we are building

A working cold-emailing tool for Indian startup jobs.

The user adds a resume, gets a ranked list of real startups with live open roles and the founder to write to, opens a profile, reviews a short grounded email, sends it to themselves for testing, and tracks the follow-up.

Five screens and one flow:

1. `/` add background.
2. `/matches` ranked startups and founders.
3. `/startup/:id` founder and company profile with live roles.
4. `/compose/:id` email review, guardrails, test send.
5. `/tracker` outreach status and follow-ups.
6. `/data` data provenance and email verification sample.

Success means a reviewer can run `docker compose up` and complete that flow on real data without a manual database step.

## 2. Brief to build trace

| Assignment requirement (`docs/ASSIGNMENT.md`) | Build item | Proof |
| --- | --- | --- |
| Add your background from CV or profile | Resume PDF parse in browser, paste fallback, editable facts | Playwright upload test |
| Find the right people, ranked, with reasons | Deterministic score 0 to 100 on real startups, top 3 reason chips | API test plus UI test |
| Profile view of each person | Founder, company, live roles, why-you-fit table | Playwright profile test |
| Short personalised email from shared facts | Slot-filled email from profile and startup facts | Composer test |
| User reviews and edits before send | Editable subject and body, word count, grounding linter | Playwright edit test |
| Do not email real founders | Test send only, `to` is always the user's own email | Automated URL test |
| Track who was contacted and what happened | Three-stage tracker, notes, due dates, CSV | API and UI tests |
| Own database of Indian startups and founders | Public ATS boards plus curated founder facts | Data page counts |
| Explain email finding and cost per 1,000 | Pattern, MX lookup, published inbox scan, cost note | Methodology doc and `/data` |
| Free tools, no API keys | No LLM API, no paid service, no secret in repo | grep check in CI script |
| Strong UI/UX | Warm paper, ink, one accent, fast list and detail views | Manual review |

## 3. Rules that decide the build

1. No mock startup or job rows. The only fixtures are test inputs, and they never enter the product database.
2. No LLM API and no API keys. The email is deterministic slot filling from verified facts.
3. No embeddings or vector database. The score is arithmetic and every point has a reason.
4. No real email sending. Gmail and Outlook deeplinks always address the user, never the founder.
5. No scraping of LinkedIn, Wellfound, or sites that block it. Public ATS JSON endpoints and public company pages only.
6. No auth, payments, maps, auto-apply, or admin panel. They are not in the assignment and would slow the core flow.
7. One Docker Compose file runs Postgres, FastAPI, and the React build.
8. Playwright tests run against the Docker stack, not a mocked API.

## 4. Real data plan

### 4.1 Live boards already verified

Checked on 6 December 2026 with direct requests to the public endpoints. 24 Indian startups, 25 boards because Mindtickle appears on two providers, about 800 raw postings. After the India/remote and test-posting filters, ingest kept 640 active jobs.

| Provider | Startups | Raw postings | Kept |
| --- | --- | --- | --- |
| Greenhouse | CloudSEK, Druva, Glance, Groww, HighRadius, Observe.AI, Slice | 152 | 92 |
| Lever | CRED, Meesho, Mindtickle, Paytm, Zeta | 309 | 280 |
| Ashby | Atlan, Sarvam AI | 56 | 52 |
| SmartRecruiters | Cars24, Freshworks, InterviewBit, Mindtickle, Newton School, NoBroker, Refyne, Swiggy, Unacademy, Upstox, ixigo | 287 | 216 |

The product will not hardcode these counts. The ingest run writes the real numbers, and `/data` reads them from Postgres.

### 4.2 Ingestion

- Seed file: `api/seed/startups.json` with one row per startup: id, name, domain, city, sector, stage, careers URL, board type, board slug, founder facts, why picked.
- Fetchers for Greenhouse, Lever, Ashby, Workable, and SmartRecruiters.
- Every fetch is public JSON. No headless browser, no proxy, no captcha.
- Normalise into: external id, title, location, level, workplace, apply URL, posted date.
- Upsert by `(startup_id, external_id)`. Update `last_seen`, set `is_active=false` when a posting disappears.
- Extract tech tokens from job titles and descriptions to support the stack score. No invented stacks.
- One command: `docker compose run --rm ingest`.
- Re-run on demand. The data page shows the last successful sync per board.

### 4.3 Founder facts

Founder name, role, bio, and LinkedIn are curated from public company pages, founder pages, and Wikipedia. If a field cannot be sourced, it stays empty and the UI hides it. No guessed bios. No scraped personal email.

### 4.4 If a board breaks

The row stays in the database, the job count drops to the real number, and `/data` marks the board as failing. The app never fills the gap with fake jobs.

## 5. Stack and repository

- Postgres 16.
- FastAPI, SQLAlchemy 2, psycopg 3, Pydantic.
- React 19, TypeScript, Vite.
- Playwright for browser tests.
- Docker Compose for one-command local run.

```
milo/
  docker-compose.yml
  .env.example
  README.md
  docs/
    ASSIGNMENT.md
    PLAN.md
    FINAL_PLAN.md
    METHODOLOGY.md
  api/
    Dockerfile
    requirements.txt
    app/
      main.py
      db.py
      models.py
      schemas.py
      scoring.py
      compose.py
      ats.py
      seed.py
      verify.py
    seed/startups.json
    tests/
  web/
    Dockerfile
    package.json
    playwright.config.ts
    src/
    e2e/
```

Environment: `DATABASE_URL`, `APP_ORIGIN`, `TEST_MODE=true`. No other secrets. `.env` is ignored; `.env.example` is committed.

## 6. Data model

Four tables. Nothing else.

`users`
- id, email, name, resume_text, profile JSONB, created_at.
- profile keys: education, companies, skills, interests, target_role, experience, cities, stages, links.
- No password. The browser keeps the user id. This is a single-user assignment build, not an account system.

`startups`
- id, name, domain, city, sector, stage, careers_url, board_type, board_slug.
- founder_name, founder_role, founder_linkedin, founder_bio, why_picked.
- tech JSONB, hiring_email_published, email_pattern, mx_ok, mx_host, mx_checked_at.
- last_verified, last_sync_status.

`jobs`
- id, startup_id, external_id, title, location, level, workplace, apply_url.
- posted_at, first_seen, last_seen, is_active, raw JSONB.
- Unique on (startup_id, external_id).

`outreach`
- id, user_id, startup_id, status (`to_contact`, `contacted`, `replied`).
- subject, body, tone, first_sent_at, next_followup_at, followup_count, reply_at, notes, updated_at.
- Unique on (user_id, startup_id).

No matches table. Scoring is cheap and runs on request. No embeddings.

## 7. API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | DB and app health |
| POST | `/api/profiles` | Create or update profile, returns user id |
| GET | `/api/profiles/{id}/matches` | Ranked startups, filters as query params |
| GET | `/api/startups/{id}` | Dossier, active roles, email transparency |
| GET | `/api/startups/{id}/draft` | Grounded draft for a user and tone |
| POST | `/api/drafts/validate` | Word count, grounding, spam checks |
| POST | `/api/outreach` | Save draft or mark contacted |
| PATCH | `/api/outreach/{id}` | Status, notes, reply |
| GET | `/api/users/{id}/outreach` | Tracker rows and due state |
| GET | `/api/users/{id}/outreach.csv` | CSV export |
| GET | `/api/data/status` | Counts, ATS breakdown, board health, MX audit |

## 8. Matching

Score = stack 30 + sector 30 + hiring 20 + city 10 + stage 10.

- Stack: 10 per user skill found in the startup's active job titles or extracted tech tokens, capped at 30.
- Sector: 30 exact interest match, 15 adjacent, 0 otherwise. Adjacency table is fixed and small.
- Hiring: 20 when at least two active roles fit the user's level, 12 for at least one active role, 0 otherwise.
- City: 10 for a preferred city or a remote role, 5 for hybrid, 0 otherwise.
- Stage: 10 when the startup stage is in the user's preferences, 5 otherwise.
- Tie-break: more relevant open roles, then name.

Reasons are generated from the same numbers, for example `Stack: Python, FastAPI`, `6 backend roles`, `Bengaluru`, `Fintech`. No reason is written that the score did not use.

Cold start: if fewer than five startups score above zero, include adjacent-sector startups with an explicit `Adjacent sector` reason. The badge is honest; the score is not inflated.

## 9. Email generation and safety

No model call. One template with slots and a small tone switch.

Subject: `Quick note on the {role} role at {startup}`.
Body:
- `Hi {founder_first_name},`
- Line 1: who the user is, built from degree or current company plus the strongest proof link.
- Line 2: connects one verified user fact to one live role, tech token, or product fact.
- Line 3: `Open to a 10 minute chat about the {role} role? My resume and work are linked below.`
- Sign-off with name and links.

Rules:
- 65 to 110 words. Below or above is visibly flagged.
- Same tone switch for Direct, Warm, Formal. It changes phrasing only, never facts.
- Grounding linter checks every capitalised entity, number, and tech term in line 2 against the union of user facts and startup facts. Unknown token blocks save and explains why.
- Spam list blocks phrases such as `synergy`, `rockstar`, `ninja`, `kindly revert`, `hope this finds you well`.
- Follow-up 1 is day 4. Follow-up 2 is day 9. Both reference the same real role.
- Test mode is on and is the only mode in the submitted build. Gmail and Outlook links use the user's email in `to`, with `[TEST TO: founder at startup]` in the subject. The founder address is never used.
- The user can copy the email and send it manually. That is the honest path during the assignment.

Email finding:
- Infer the pattern from the domain (`first@`, `first.last@`) and show it as a guess.
- Check MX with a real DNS lookup at ingest time. Store the result and timestamp.
- Scan the company's public contact and careers pages for a published `jobs@`, `careers@`, or `founders@` inbox. Show it if found.
- Do not show or use an unverified personal address.
- SMTP and catch-all probing is not run. It needs outbound port 25 or a paid verifier and would add a failure mode. The methodology doc states this.
- Cost of the implemented path: 0 per 1,000 founders for DNS and public page checks. A paid verifier is optional and not part of the build.

## 10. Phases

Work in order. Do not start the next phase until the check passes.

### Phase 0 - Scaffold (30 min)
- Root files, Docker Compose, Postgres healthcheck, FastAPI health route, React build served by nginx, API proxy.
- Check: `docker compose up --build` returns `ok` from `/api/health`, and the React shell loads.

### Phase 1 - Data (2 h)
- Curate 24 real startup rows with founder facts and sources.
- Implement five ATS fetchers, normalisation, upsert, stale marking, tech extraction.
- Implement MX check and published inbox scan.
- Check: ingest writes at least 300 active India or remote jobs from at least 20 boards, and `/api/data/status` shows real counts.

### Phase 2 - API (2 h)
- Profiles, matches, dossier, draft, validate, outreach, CSV, data status.
- Check: pytest covers scoring, reasons, grounding, word count, due dates, CSV escaping.

### Phase 3 - Core UI (3 h)
- Onboarding with pdfjs-dist, editable facts, target role, experience, cities, links.
- Matches with filters, sort, keyboard `j`/`k`/`Enter`/`c`.
- Startup dossier with live roles and why-you-fit table.
- Check: Playwright completes upload to matches to dossier.

### Phase 4 - Compose and tracker (2 h)
- Composer with tone, word counter, grounding and spam warnings.
- Test-send deeplinks, follow-up tabs, save.
- Tracker with three stages, notes, due banner, CSV.
- Check: Playwright edits a draft, blocks a bad entity, saves, marks sent, sees the due date.

### Phase 5 - Data page, docs, tests (2 h)
- Data page with counts, board health, MX audit.
- README references `docs/ASSIGNMENT.md` and gives setup.
- Methodology doc with the nine assignment headings and real numbers.
- Check: full Playwright suite passes against Docker. README setup works from a clean volume.

### Phase 6 - Deploy and submit (1 h)
- Optional hosted link if free hosting cooperates. GitHub with Docker setup is the guaranteed deliverable.
- Run the secret grep, confirm test mode, record the walkthrough.
- Check: submit links in the Tally form before 5:00 PM IST.

If time runs short, cut in this order: hosted deploy, data page polish, tone variants, keyboard shortcuts. Never cut the core flow, grounding, test-only send, or real data.

## 11. Tests

Backend, pytest:
- Score bounds, each component, reasons match components.
- Adjacent sector fallback.
- Draft word count and grounding pass and fail cases.
- Follow-up due dates at day 4 and day 9.
- CSV escaping.
- MX result shape.

Browser, Playwright:
- Onboarding with a real PDF fixture generated from known text, plus the paste path.
- Matches render real startups and filter.
- Startup dossier shows at least one active role.
- Compose: edit, bad entity blocks, spam warning, word count.
- Test send link has the user's address and never the founder.
- Tracker: save, mark sent, due date, CSV download.
- Data page counts are greater than zero and match the API.

Rules:
- Tests run against Docker Compose with the real database.
- No test asserts a hardcoded startup or job count. It asserts counts are positive and consistent.
- The only test fixture is the candidate profile and the PDF. No fake startup rows.

## 12. Deliverables

1. GitHub repository with `README.md`, `.env.example`, Docker setup, and a short architecture note.
2. Working local build via `docker compose up --build`.
3. Methodology doc draft in `docs/METHODOLOGY.md`, ready to paste into Google Docs with the exact nine headings from `docs/ASSIGNMENT.md`.
4. Data note with startup count, source, founder-email approach, and cost per 1,000.
5. Optional hosted link.
6. Tally submission before the deadline.

## 13. Limits to state in the doc

- 24 verified startups, not 65. Every row has live jobs. The sample is small and real.
- Founder data is curated, not scraped from LinkedIn. Some LinkedIn fields may be empty.
- No LLM. Personalisation is deterministic and grounded, so it is less varied than a model-written email.
- SMTP and catch-all verification were not run. MX and published inbox checks were.
- No real email is sent from the product during the assignment.
- No accounts. The profile id lives in the browser.
- The live boards can change or rate-limit. The data page shows the truth when they do.

## 14. Definition of done

- [ ] `docker compose up --build` starts the full stack.
- [ ] Ingest fetches real jobs and stores them.
- [ ] A new resume reaches ranked matches with reasons.
- [ ] A founder profile shows live roles and why-you-fit.
- [ ] A draft is grounded, editable, and fails on a fake entity.
- [ ] Test send addresses the user only.
- [ ] Tracker saves status, calculates follow-ups, exports CSV.
- [ ] Data page shows real counts and board health.
- [ ] Playwright suite passes.
- [ ] README references `docs/ASSIGNMENT.md`.
- [ ] Methodology doc is complete and honest.
- [ ] No secrets in git.
- [ ] Tally submitted.
