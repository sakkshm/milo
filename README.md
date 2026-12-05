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

Startup and job data comes from official public ATS endpoints: Greenhouse, Lever, Ashby, SmartRecruiters, and Workable. The current seed uses four of them. Founder facts are curated from public company pages and Wikipedia. No scraping of LinkedIn or Wellfound. No fake rows. The data page shows the real sync status.

## Email safety

The submitted build sends only to your own email. Gmail and Outlook links never address a founder.
