# Milo

A cold-emailing tool for Indian startup jobs.

Add a resume, get ranked startups with live open roles and the founder to write to, review a short grounded email, send it to yourself for testing, and track the follow-up.

## Read first

- Brief and source of truth: [`docs/ASSIGNMENT.md`](docs/ASSIGNMENT.md)
- Product scope: [`docs/FINAL_PLAN.md`](docs/FINAL_PLAN.md)
- Build order: [`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md)
- Original feature notes: [`docs/PLAN.md`](docs/PLAN.md)

## Run

```
cp .env.example .env
docker compose up --build -d
docker compose run --rm ingest
```

Open `http://localhost:8080`.

## Tests

```
docker compose exec api pytest -q
cd web && npx playwright test
```

## Data

Startup and job data comes from official public ATS endpoints: Greenhouse, Lever, Ashby, SmartRecruiters, Workday, and Workable. The current seed uses five of them. Founder facts are curated from public company pages and Wikipedia. No scraping of LinkedIn or Wellfound. No fake rows. The data page shows the real sync status.

## Email safety

The submitted build sends only to your own email. Gmail and Outlook links never address a founder.

## Method and data

- Methodology (nine headings): [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md)
- Data note: [`docs/DATA.md`](docs/DATA.md)
- Live provenance in the app: `/data` (counts, board health, MX audit)

## Known limits

- 27 startups, 714 roles. Small and real, not scraped from LinkedIn.
- No LLM. Emails are deterministic and grounded, less varied than model-written ones.
- SMTP and catch-all verification not run. MX and published inbox only.
- No accounts or passwords. Login is email-identified only. The profile id lives in the browser.
- No hosted link yet. Local Docker is the guaranteed path.
