# Milo - Build Plan

This is the execution plan. Product scope is in `docs/FINAL_PLAN.md`. The brief is `docs/ASSIGNMENT.md`.

Rules while building:

- Commit after every phase.
- Every phase ends with the check written in it. If the check fails, fix it before moving on.
- No mock rows in the product database. Test fixtures live under `api/tests/fixtures` and `web/e2e/fixtures`.
- No new dependency unless the phase cannot be done without it.
- No secrets. `.env` stays ignored.

## Phase 0 - Scaffold and Docker

Create:

```
docker-compose.yml
.env.example
.gitignore
README.md
api/Dockerfile
api/requirements.txt
api/app/__init__.py
api/app/main.py
api/app/db.py
web/Dockerfile
web/package.json
web/vite.config.ts
web/tsconfig.json
web/index.html
web/nginx.conf
web/src/main.tsx
web/src/App.tsx
```

Compose services:

- `db`: `postgres:16-alpine`, user `milo`, password from env, volume, healthcheck `pg_isready`.
- `api`: build `api/`, depends on `db` healthy, port 8000, runs `python -m app.db_init` then `uvicorn app.main:app --host 0.0.0.0`.
- `ingest`: same image as api, depends on db healthy, runs `python -m app.ingest`, exits.
- `web`: build `web/`, nginx serves the Vite build and proxies `/api` to `api:8000`, port 8080.

`api/app/db.py`:

- `DATABASE_URL` from env.
- SQLAlchemy engine with `pool_pre_ping=True`.
- `SessionLocal`, `Base`, `get_db`.
- `db_init.py` calls `Base.metadata.create_all`.

`api/app/main.py`:

- FastAPI app, CORS for `APP_ORIGIN`.
- `GET /api/health` does `SELECT 1`, returns `{"status":"ok"}`.

Check:

```
docker compose up --build -d
curl -s localhost:8080/api/health
```

Expected: `{"status":"ok"}` and the React shell loads at `localhost:8080`.

## Phase 1 - Real data

Create:

```
api/seed/startups.json
api/app/models.py
api/app/ats.py
api/app/ingest.py
api/app/verify.py
```

Seed row shape:

```json
{
  "id": "sarvam-ai",
  "name": "Sarvam AI",
  "domain": "sarvam.ai",
  "city": "Bengaluru",
  "sector": "AI/Infra",
  "stage": "Series A",
  "careers_url": "https://www.sarvam.ai/careers",
  "board_type": "ashby",
  "board_slug": "sarvam",
  "founder_name": "from public source",
  "founder_role": "Co-founder",
  "founder_linkedin": "",
  "founder_bio": "one sourced sentence",
  "why_picked": "one sourced sentence on the product or market",
  "hiring_email_published": ""
}
```

Seed rules:

- 24 rows, one per verified board. Mindtickle gets one row and two boards, so the fetcher list holds both provider and slug.
- Empty string when a fact is not sourced.
- Store a `source_url` for founder facts in the seed file. It is not exposed in the UI, but it keeps curation honest.
- No invented founder bios.

ATS mappings:

| Provider | List endpoint | Fields |
| --- | --- | --- |
| Greenhouse | `https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true` | `id`, `title`, `location.name`, `absolute_url`, `updated_at`, `content` |
| Lever | `https://api.lever.co/v0/postings/{slug}?mode=json` | `id`, `text`, `categories.location`, `hostedUrl`, `createdAt`, `descriptionPlain` |
| Ashby | `https://api.ashbyhq.com/posting-api/job-board/{slug}?includeCompensation=true` | `id`, `title`, `location`, `applyUrl`, `publishedAt`, `descriptionHtml` |
| Workable | `https://apply.workable.com/api/v1/widget/accounts/{slug}` | `id`, `title`, `city`, `url`, `published`, `description` |
| Workday | `https://{tenant}.wd{N}.myworkdayjobs.com/wday/cxs/{tenant}/{board}/jobs` POST `{"limit":20,"offset":N}` | `bulletFields[0]`, `title`, `locationsText`, `externalPath`, `postedOn` |
| SmartRecruiters | `https://api.smartrecruiters.com/v1/companies/{slug}/postings?limit=100` then `/postings/{id}` for detail | `id`, `name`, `location.city`, `ref`, `releasedDate` |

Normalisation:

- Job id: `sha1(startup_id + ":" + external_id)[:32]`.
- Level from title: `intern` for intern, `fresher` for trainee or graduate, `senior` for senior, staff, lead, principal, head, director, else `early`.
- Workplace: `remote`, `hybrid`, or `onsite` from location and title.
- City: map Bengaluru and Bangalore, Delhi and Gurugram and Noida to Delhi NCR, Mumbai, Pune, Chennai, Hyderabad. Unknown stays as written.
- Keep only India locations or remote. Drop other countries.
- Tech tokens: match against a fixed list of 80 common terms in title and description. Store the unique list on the startup row.

Upsert:

- Insert new jobs.
- On conflict, update `last_seen`, title, location, apply URL, `is_active=true`.
- After a board is fetched, set `is_active=false` for that startup's jobs not seen in this run.
- Set `startups.last_verified` and `last_sync_status` after each board.

Verification:

- `verify.py` reads domains from startup rows.
- MX lookup with `dnspython`, store `mx_ok`, `mx_host`, `mx_checked_at`.
- Fetch `https://{domain}/careers` and `https://{domain}/contact`, scan for `mailto:` values matching `jobs@`, `careers@`, `founders@`, `hello@`. Store the first relevant one in `hiring_email_published`.
- Timeout 10 seconds per request. Failures are recorded as failures.

Check:

```
docker compose run --rm ingest
docker compose exec db psql -U milo -d milo -c "select count(*) from jobs where is_active;"
```

Expected: at least 300 active India or remote jobs from at least 20 boards. If it is lower, inspect the per-board errors printed by ingest before changing the filter.

## Phase 2 - API

Create:

```
api/app/schemas.py
api/app/scoring.py
api/app/compose.py
api/app/routers/profiles.py
api/app/routers/startups.py
api/app/routers/outreach.py
api/app/routers/data.py
```

Profile create:

```
POST /api/profiles
{
  "name": "string",
  "email": "user@example.com",
  "resume_text": "string",
  "profile": {
    "education": "string",
    "companies": ["string"],
    "skills": ["Python", "FastAPI"],
    "interests": ["Fintech"],
    "target_role": "Backend/Systems",
    "experience": "Fresher 0-1y",
    "cities": ["Bengaluru"],
    "stages": ["Seed", "Series A"],
    "links": {"github": "", "portfolio": "", "writing": ""}
  }
}
```

Response: `{ "id": "uuid" }`.

Matches:

```
GET /api/profiles/{id}/matches?city=&sector=&stage=&workplace=&sort=score&q=
```

Each row:

```json
{
  "startup_id": "sarvam-ai",
  "name": "Sarvam AI",
  "founder_name": "string",
  "founder_role": "string",
  "city": "Bengaluru",
  "sector": "AI/Infra",
  "stage": "Series A",
  "score": 82,
  "open_roles": 47,
  "reasons": ["Stack: Python", "47 roles open", "Bengaluru"],
  "last_seen": "2026-12-06T..."
}
```

Dossier:

```
GET /api/startups/{id}?user_id=uuid
```

Returns startup facts, active jobs (title, level, workplace, apply URL, first seen), score breakdown, top roles that match, email transparency fields.

Draft:

```
GET /api/startups/{id}/draft?user_id=uuid&tone=direct
```

Returns `{subject, body, connection_line, role, word_count}`.

Validate:

```
POST /api/drafts/validate
{ "user_id": "uuid", "startup_id": "id", "body": "string" }
```

Returns `{word_count, word_status, blocked_tokens, spam_hits, ok}`.

Outreach:

```
POST /api/outreach
{ "user_id": "uuid", "startup_id": "id", "subject": "...", "body": "...", "tone": "direct", "status": "to_contact" }
```

Save is upsert on `(user_id, startup_id)`. Marking contacted sets `first_sent_at=now` and `next_followup_at=now + 4 days`. Follow-up 1 sets `followup_count=1` and `next_followup_at=now + 5 days`. Replied sets `reply_at=now`.

CSV:

```
GET /api/users/{id}/outreach.csv
```

Columns: startup, founder, role, score, status, first_sent, followup_due, notes. Use Python `csv` with `\\r\\n` and quote fields.

Data status:

```
GET /api/data/status
```

Returns startup count, active job count, jobs per provider, per-board health, last sync, and the MX audit sample.

Scoring implementation in `scoring.py`:

- Pure functions, no DB access. Inputs are the profile and startup plus jobs.
- Score pieces return both the number and the reason string.
- Keep the adjacency map in one constant.
- Test with plain dicts. No database needed.

Compose implementation in `compose.py`:

- Pure functions. Input profile and startup and jobs. Output subject, body, connection line.
- Choose the top role by level and stack match.
- Connection line uses at most one tech token and one role.
- Grounding tokeniser: capitalised words, numbers, and tech terms. Compare lowercased against allowed tokens.
- Word count is `len(body.split())`.

Check:

```
docker compose exec api pytest -q
```

Expected: scoring, compose, due date, and CSV tests pass.

## Phase 3 - Core UI

Create:

```
web/src/lib/api.ts
web/src/lib/profile.ts
web/src/lib/pdf.ts
web/src/lib/validate.ts
web/src/pages/Onboard.tsx
web/src/pages/Matches.tsx
web/src/pages/Startup.tsx
web/src/components/Layout.tsx
web/src/components/ProfilePanel.tsx
web/src/components/MatchCard.tsx
web/src/components/ReasonChip.tsx
web/src/styles.css
```

Routes:

- `/` onboarding.
- `/matches` list.
- `/startup/:id` dossier.
- `/compose/:id` composer.
- `/tracker` tracker.
- `/data` data.

Onboarding:

- Drop zone plus file input for PDF.
- `pdfjs-dist` extracts text. Sort text items by page, then `y` descending, then `x` ascending. Join with spaces, preserve line breaks on large `y` gaps.
- Textarea fallback.
- After extraction, fill facts: name from first line, email and links by regex, skills from a fixed list, education and companies as free text. Everything is editable.
- Required: name, email, at least 100 characters of resume text, at least 2 skills, target role, experience, at least one city, at least one sector interest.
- Save calls `POST /api/profiles`, stores id in `localStorage`, goes to `/matches`.

Matches:

- Fetch on load with the stored user id. If none, go to `/`.
- Filter bar: search, city, sector, stage, workplace, sort.
- Card: score, startup, founder, city, stage, open roles, top 3 reasons.
- Keyboard: `j`, `k` move focus, `Enter` opens, `c` opens compose.
- Empty state explains how to widen filters.

Dossier:

- Header: startup, founder, sector, stage, city, last verified.
- Why you fit table: user fact, startup fact, match or gap.
- Roles table: title, level, workplace, first seen, apply link. Show up to 20 with a load more.
- Email block: pattern, MX status, published inbox, and a note that the founder address is not used in test mode.
- Primary action: write email.

Check: Playwright test uploads a PDF fixture, gets matches, opens a startup.

## Phase 4 - Compose, tracker, data

Create:

```
web/src/pages/Compose.tsx
web/src/pages/Tracker.tsx
web/src/pages/Data.tsx
web/src/components/GmailLink.tsx
web/src/components/WordMeter.tsx
web/src/components/StageColumn.tsx
```

Compose:

- Tabs: Initial, Follow-up 1, Follow-up 2.
- Tone: Direct, Warm, Formal. Changing tone refetches the draft.
- Subject and body editable.
- Word counter: green 65 to 110, amber 111 to 130, red above 130 or below 65.
- Linter runs on every edit with a 250 ms debounce against `/api/drafts/validate`.
- Blocked tokens are highlighted with a plain list under the editor.
- Save draft writes `to_contact`.
- Test send opens Gmail or Outlook in a new tab. `to` is the user's email. Subject starts with `[TEST TO: {founder} at {startup}]`.
- After opening, ask the user to confirm, then PATCH to `contacted`.

Tracker:

- Three columns: To contact, Contacted, Replied.
- Card shows startup, founder, role, score, last action, next due.
- Overdue or due-today banner at the top.
- Detail drawer: notes, status, follow-up button, reply date.
- CSV button downloads from the API.

Data:

- Counts and provider breakdown from `/api/data/status`.
- Board table: startup, provider, active roles, last verified, status.
- MX audit table: domain, pattern, MX, published inbox, checked at.
- Plain note on what was not checked (SMTP).

Check: Playwright completes compose edit, bad token block, test link assertion, tracker round trip, CSV download, data page counts.

## Phase 5 - Tests and docs

Create:

```
api/tests/test_scoring.py
api/tests/test_compose.py
api/tests/test_outreach.py
api/tests/conftest.py
web/playwright.config.ts
web/e2e/onboard.spec.ts
web/e2e/matches.spec.ts
web/e2e/compose.spec.ts
web/e2e/tracker.spec.ts
web/e2e/data.spec.ts
web/e2e/fixtures/resume.pdf
docs/METHODOLOGY.md
docs/DATA.md
```

Playwright config:

- `baseURL: http://localhost:8080`.
- One project, chromium.
- `webServer` off. The test command requires the Docker stack to be up.
- Trace on first retry.

Test rules:

- Assert positive counts, never exact startup or job counts.
- PDF fixture is generated once by a small script with known text. Commit both the script and the PDF.
- Test send assertion: `to` equals the profile email, and the founder email is absent from the URL.

README:

- What it is.
- Source of truth: `docs/ASSIGNMENT.md`.
- `cp .env.example .env`
- `docker compose up --build`
- open `localhost:8080`
- ingest command
- test commands
- data source note
- known limits

`docs/METHODOLOGY.md`: the nine headings from the assignment, filled with real numbers from the build and the decisions in `FINAL_PLAN.md`. No placeholders at submission time.

Check:

```
docker compose up --build -d
docker compose run --rm ingest
cd web && npx playwright test
```

Expected: all specs pass, including the test-send safety assertion.

## Phase 6 - QA and submit

- Fresh volume run: `docker compose down -v && docker compose up --build -d`, then ingest, then open the app.
- Check data page shows today's date.
- Run `git grep -nE "sk-|gsk_|AIza|Bearer|password"` and confirm only `.env.example` placeholders.
- Confirm no `to=` founder address in any code path.
- Record a short walkthrough.
- Fill the Tally form with the repo link, hosted link if available, methodology doc link, and the database note.

## File creation order

1. Root and Docker.
2. Models and health.
3. Seed and one fetcher.
4. Remaining fetchers and verify.
5. Scoring and tests.
6. Compose and tests.
7. Profile and matches endpoints.
8. Onboarding and matches UI.
9. Dossier endpoint and UI.
10. Draft and validate endpoints and composer UI.
11. Outreach endpoints and tracker UI.
12. Data endpoint and page.
13. Playwright specs.
14. Docs and README.
15. QA and submit.

## Commands

```
docker compose up --build -d
docker compose logs -f api
docker compose run --rm ingest
docker compose exec api pytest -q
docker compose exec db psql -U milo -d milo
cd web && npx playwright test
docker compose down -v
```

## Cut list if time runs short

Cut in this order:

1. Hosted deploy.
2. Data page charts and per-board detail.
3. Tone variants beyond Direct.
4. Keyboard shortcuts.
5. Follow-up 2.

Do not cut: onboarding, matches, dossier, grounded draft, test-only send, tracker, real data, Playwright core flow, README, methodology doc.
