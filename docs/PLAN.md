## Milo — Extended Engineering Plan & Feature Specification (`PLAN.md`)

To pass Proofr's evaluation—working end-to-end tool, sharp judgment Doc, real hiring database, frugal engineering, and product thinking—before **Monday, 7 Dec 2026, 6:00 PM IST**, the architecture must optimize for **zero-cost deployment, deterministic explainability, strict anti-hallucination guards, and verifiable real-time job data** rather than bloated LLM pipelines.

---

### 1. Architectural Refinements & Trade-Off Analysis

| Decision Area | Chosen Approach | Rejected Alternative | Trade-Off & Why It Wins for Proofr |
| --- | --- | --- | --- |
| **Resume Parsing** | Client-side `pdfjs-dist` text extraction + deterministic regex/keyword NER (`skills`, `colleges`, `companies`, `links`) + optional single-pass Groq/Gemini JSON structured extraction | Heavy server-side OCR / LangChain multi-agent parsing | Zero server CPU/memory overhead on free-tier Render; instant `< 2s` extraction; client keeps raw PDF in browser (privacy-first, matching GullyHire's local ATS checker). |
| **Matching & Ranking** | Hybrid **Deterministic Weighted Scorer (0–100)** + local `all-MiniLM-L6-v2` (ONNX/FastEmbed) cosine tie-breaker | Pure LLM ranking or hosted vector DB (Pinecone/Qdrant) | Zero recurring API cost; 100% reproducible; every score point maps directly to an explainable UI reason chip without black-box opacity. |
| **Email Generation** | **Constrained Slot-Filling**: Fixed high-converting template (`< 110` words) + **1 AI-generated connection sentence** validated by an entity-intersection verifier | Freeform full-email LLM generation | Eliminates hallucinated metrics, fake alumni ties, and cringe AI fluff; blocks save/send if any proper noun or number in the AI line is absent from `user_facts ∩ startup_facts`. |
| **Email Delivery** | `[https://mail.google.com/mail/?view=cm&fs=1&to=...&su=...&body=](https://mail.google.com/mail/?view=cm&fs=1&to=...&su=...&body=)...` + Outlook Web deeplink + `mailto:` fallback, gated behind a **"Test Send to Self"** mode during assignment evaluation | SMTP relay / Gmail OAuth `gmail.send` scope | Avoids Google OAuth CASA security review, domain warmup requirements, and accidental real-founder sends while preserving a real 1-click user-reviewed send flow. |
| **Data Ingestion** | Public keyless ATS JSON endpoints (Greenhouse, Lever, Ashby, Workable, SmartRecruiters) + daily GitHub Actions cron committing `startups.json` + syncing Neon Postgres | Playwright/headless scraping of LinkedIn/Wellfound | 100% ToS-compliant, zero proxy/CAPTCHA costs, sub-15s ingestion runtime, and self-documenting provenance via git commit history. |

---

### 2. Extended Feature Specification (P0 & P1)

#### Module F1: Onboarding & Verified Fact Extraction (`/onboard`)

* **Multi-Modal Input:**
* Drag-and-drop PDF upload parsed in-browser via `pdfjs-dist` (zero file upload latency, handles multi-column layouts by sorting text items by `y` then `x` coordinates).
* Plain-text paste fallback and "Load Sample Candidate Profile" button (1-click demo mode for reviewers).


* **3 Targeted Context Prompts (Mapped-style):**
1. *Background Anchor:* Current college/degree, graduation year, hometown/current city, and past internships/companies.
2. *Target Role & Location:* Desired function (`Backend/Systems`, `AI/ML`, `Full-Stack`, `Product/Growth`), experience band (`Intern`, `0–1 yr`, `1–3 yrs`), and city preference (`Bengaluru`, `Delhi NCR`, `Mumbai`, `Remote`).
3. *Proof-of-Work Links:* GitHub URL, live deployment/portfolio URL, or published writing/research link (inspired by Rightfit).


* **Interactive Facts Inspector:**
* Structured editable chips for `Education`, `Past Companies`, `Core Stack`, `Domain Interests`, `Target Cities`, and `Proof Links`.
* **Guardrail:** Blocks progression to `/matches` if extracted text is `< 100` characters or fewer than 2 skills/facts exist.



#### Module F2: Founder & Hiring-Now Discovery (`/matches`)

* **Explainable Match Card:**
* Displays Founder Name, Title, Startup Name, City, Stage (`Seed`, `Series A`, `Series B+`, `Bootstrapped`), Sector badge, **Match Score (`0–100`)**, **Hiring-Now Badge** (e.g., `4 open roles · refreshed 6h ago`), and **Top 3 Reason Chips** (e.g., `Stack: Go + Postgres`, `3 Backend roles open`, `Bengaluru match`).


* **Multi-Faceted Filtering & Sorting:**
* **Sort:** `Best Match (Score)`, `Most Active Hiring (Open Roles)`, `Newly Posted (< 7 days)`.
* **Filters:** City, Sector (`AI/Infra`, `Fintech`, `SaaS`, `Consumer`, `Health/Deeptech`), Stage, Workplace (`Remote`, `Hybrid`, `Onsite`), and `Has Published Hiring Inbox`.
* **Keyboard Navigation:** `j` / `k` to move focus across cards, `Enter` to inspect profile, `c` to jump straight to Compose.


* **Cold-Start Guarantee:** If a user's niche stack yields `< 5` strict keyword hits, semantic similarity (`all-MiniLM-L6-v2`) surfaces adjacent domain matches with transparent reason tags (`Adjacent domain: Distributed Systems`).

#### Module F3: Founder & Company Dossier (`/founder/:id`)

* **Founder Context Block:** Role, LinkedIn link, concise background summary, and **"Why You Fit" Diff Table** comparing User Facts vs. Startup Stack/Open Roles/Thesis.
* **Live Open Roles Table (GullyHire Engine):**
* Columns: `Role Title`, `Level` (`Intern` / `Fresher` / `Early` / `Senior`), `Location / Remote`, `First Seen`, and direct `Apply on Company ATS ↗` button (routes straight to official Greenhouse/Lever/Ashby URL with zero middleman redirects).


* **Email Pattern & Verification Transparency:**
* Shows inferred corporate email format (e.g., `{first}@{domain}`), MX record status, and whether a public `jobs@` / `founders@` inbox is published—never exposing unverified personal emails.



#### Module F4: Grounded Milo Compose (`/compose/:id`)

* **Constrained Generation Engine:**
* **Template Skeleton (`< 110` words, mobile-scannable):**
* *Subject:* `[Shared Hook] | [User Headline] — [Target Role/Team] at [Startup]`
* *Salutation:* `Hi [Founder First Name],`
* *Line 1 (User Identity):* 1 crisp sentence stating degree/company + strongest proof-of-work metric/link.
* *Line 2 (AI Grounded Connection):* Single sentence connecting a verified user fact to a live open role, tech stack, or product detail of the startup.
* *Line 3 (Low-Friction CTA):* `Open to a 10-min chat on [Role/Team]? Resume & GitHub linked below.`


* **Tone Toggle:** `Direct` (default, high-signal), `Warm` (community/alumni angle), `Formal` (enterprise/fintech).


* **Real-Time Pre-Send Guardrails:**
* **Live Word Counter:** Green (`65–110` words), Amber (`111–130`), Red (`> 130` — penalized for mobile readability).
* **Hallucination / Grounding Linter:** Extracts capitalized entities, numbers, and tech terms from the AI connection sentence; highlights in red and disables save if any token is missing from the union of user profile + startup record.
* **Spam-Trigger Highlighter:** Flags overused phrases (`"synergy"`, `"rockstar"`, `"ninja"`, `"kindly revert"`, `"hope this finds you well"`).


* **Safe Send & Follow-Up Tabs:**
* Tabs for `Initial Note`, `Follow-Up 1 (Day 4)`, and `Follow-Up 2 (Day 9)` (2-line same-thread bumps referencing the specific open role).
* **Assignment Safety Mode:** Toggle defaulted ON (`Test Send to My Email`) so clicking **Open in Gmail** or **Open in Outlook** pre-fills `to={user_email}` with `[TEST TO: {founder_name} @ {startup}]` prepended to the subject, ensuring zero accidental sends to real founders.



#### Module F5: Outreach Pipeline & Follow-Up Tracker (`/tracker`)

* **3-Stage Kanban & Table Toggle:** `To Contact` → `Contacted` → `Replied`.
* **Automated Follow-Up Queue:** Automatically calculates `Next Action Due` (`+4 days` after initial send, `+9 days` after Follow-Up 1) and surfaces an `Overdue / Due Today` banner.
* **Slide-Over Detail Drawer:** Stores send timestamps, tone/version used, custom call/reply notes, and outcome tags (`Positive Reply`, `Referred to Team`, `No Response`).
* **1-Click CSV Export:** Downloads clean outreach log (`Startup, Founder, Role, Score, Status, First_Sent, Followup_Due, Notes`).

#### Module F6: Data Provenance & Health Dashboard (`/data`)

* Builds evaluator trust by displaying:
* Total curated startups (`65–80`), active live jobs count, ATS breakdown (`Greenhouse`, `Lever`, `Ashby`, `Workable`, `SmartRecruiters`), and last sync timestamp.
* Per-startup verification table (`Startup`, `ATS Board`, `Open Roles`, `Last Verified`, `HTTP Status`).
* **Email Verification Sample Audit Table:** Displays the 10-founder real-world verification experiment (Domain, Pattern, MX Check, SMTP/Catch-All Result, Final Status) directly backing Section 3 of the Methodology Doc.



---

### 3. Database Schema & Indexing (SQLModel / PostgreSQL)

```sql
-- Users & extracted profile facts
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    resume_text TEXT NOT NULL,
    profile_json JSONB NOT NULL,      -- {education, companies, skills, interests, cities, links, target_role}
    embedding_json JSONB,             -- 384-dim float array from all-MiniLM-L6-v2
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Curated Indian startups (self-sourced)
CREATE TABLE startups (
    id VARCHAR(64) PRIMARY KEY,       -- slug e.g. 'razorpay', 'sarvam-ai'
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    sector VARCHAR(100) NOT NULL,
    stage VARCHAR(50) NOT NULL,
    careers_url TEXT NOT NULL,
    board_type VARCHAR(50) NOT NULL,  -- greenhouse | lever | ashby | workable | smartrecruiters | manual
    board_slug VARCHAR(120),
    hiring_email_published VARCHAR(255),
    founder_name VARCHAR(255) NOT NULL,
    founder_role VARCHAR(120) NOT NULL,
    founder_linkedin TEXT,
    founder_bio TEXT,
    why_picked TEXT NOT NULL,         -- editorial note on why this startup is worth joining
    summary_embedding JSONB,
    last_verified TIMESTAMPTZ NOT NULL
);

-- Live ATS jobs (synced daily via GitHub Actions)
CREATE TABLE jobs (
    id VARCHAR(128) PRIMARY KEY,      -- hash(startup_id + external_job_id)
    startup_id VARCHAR(64) REFERENCES startups(id) ON DELETE CASCADE,
    external_id VARCHAR(128) NOT NULL,
    title VARCHAR(255) NOT NULL,
    location VARCHAR(150),
    level VARCHAR(50),                -- intern | fresher | early | mid | senior
    workplace VARCHAR(50),            -- remote | hybrid | onsite
    apply_url TEXT NOT NULL,
    posted_at TIMESTAMPTZ,
    first_seen TIMESTAMPTZ DEFAULT NOW(),
    last_seen TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT TRUE,
    raw_json JSONB,
    UNIQUE(startup_id, external_id)
);

-- Cached deterministic + semantic match scores
CREATE TABLE matches (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    startup_id VARCHAR(64) REFERENCES startups(id) ON DELETE CASCADE,
    score INTEGER NOT NULL CHECK (score BETWEEN 0 AND 100),
    breakdown_json JSONB NOT NULL,    -- {stack: 25, sector: 30, hiring: 20, city: 10, stage: 5}
    reasons_json JSONB NOT NULL,      -- ["Stack: Python + FastAPI", "3 AI roles open", "Bengaluru"]
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (user_id, startup_id)
);

-- Drafts & outreach tracking
CREATE TABLE outreach (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    startup_id VARCHAR(64) REFERENCES startups(id) ON DELETE CASCADE,
    status VARCHAR(32) DEFAULT 'to_contact', -- to_contact | contacted | replied
    subject TEXT,
    body TEXT,
    tone VARCHAR(32) DEFAULT 'direct',
    first_sent_at TIMESTAMPTZ,
    next_followup_at TIMESTAMPTZ,
    followup_count INTEGER DEFAULT 0,
    reply_at TIMESTAMPTZ,
    notes TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, startup_id)
);

```

---

### 4. Deterministic Scoring Formula (0–100)

$$\text{Score} = S_{\text{stack}} (30) + S_{\text{sector}} (30) + S_{\text{hiring}} (20) + S_{\text{city}} (10) + S_{\text{stage}} (10)$$

1. **$S_{\text{stack}}$ (0–30):** Normalized token intersection between user skills and active job titles/descriptions (`+10` per exact tech match, capped at `30`).
2. **$S_{\text{sector}}$ (0–30):** `30` for exact target sector match, `15` for adjacent sector (e.g., `AI` ↔ `DevTools/SaaS`), `0` otherwise.
3. **$S_{\text{hiring}}$ (0–20):** `20` if $\ge 2$ active roles match the user's seniority level (`Intern`/`Fresher`/`Early`), `12` if $\ge 1$ active role exists at any level, `0` if 0 active roles.
4. **$S_{\text{city}}$ (0–10):** `10` if user's preferred city matches startup HQ or if startup has active `Remote` roles; `5` for hybrid; `0` otherwise.
5. **$S_{\text{stage}}$ (0–10):** `10` if startup stage matches user preference (`Seed`/`Series A` for founding-engineer profiles); `5` otherwise.
6. **Tie-Breaker:** Cosine similarity between `all-MiniLM-L6-v2` embeddings of `user.profile_summary` and `startup.why_picked + active_job_titles` (`0.00–0.99` added as decimal tie-break).

---

### 5. Execution Schedule to Deadline (Mon 7 Dec, 6:00 PM IST)

| Window | Milestone | Deliverable & Verification |
| --- | --- | --- |
| **Block 1 (4h)** | **Curated Indian Startup Seed & ATS Ingestion** | Curate 65 high-signal Indian startups with verified `Greenhouse`/`Lever`/`Ashby`/`Workable` slugs + founder details; run ingestion script and verify $\ge 150$ live jobs saved to `startups.json` and Neon Postgres. |
| **Block 2 (4h)** | **Backend API & Deterministic Match Engine** | Build FastAPI routes (`/profiles`, `/matches`, `/founders/{id}`, `/drafts/generate`, `/outreach`, `/export.csv`, `/data/status`) + `all-MiniLM-L6-v2` tie-breaker + grounding validator. |
| **Block 3 (5h)** | **Frontend Core Flow (`/onboard` → `/matches` → `/founder/:id`)** | React + Vite + Tailwind + shadcn UI; client-side PDF parser; editable facts panel; filterable match list with keyboard navigation and live ATS job tables. |
| **Block 4 (4h)** | **Milo Compose, Guardrails & Outreach Tracker** | Editable template + 1 AI connection sentence; word-count & grounding linter; Gmail/Outlook deeplinks with `Test Send to Self` safety lock; 3-stage Kanban + CSV export. |
| **Block 5 (2.5h)** | **10-Founder Email Verification Experiment & Cost Sheet** | Run domain MX + SMTP probe + catch-all detection on 10 curated founders; log real hit rate, bounce behavior, and exact cost per 1,000 founders in `/data` and the Doc. |
| **Block 6 (2.5h)** | **Deploy, Freshness Re-Sync & QA Pass** | Deploy FE to Vercel and API to Render; re-run ATS sync so `last_verified` shows Dec 7, 2026; verify zero secrets in git; record 90-second walkthrough GIF/video for README. |
| **Block 7 (2h)** | **Methodology Google Doc (8+1 Headings) & Tally Form** | Write concise, architectural Google Doc following Proofr's exact heading order, set permissions to *Anyone with link*, and submit Tally form before 5:00 PM IST. |

---

### 6. Pre-Submission Verification Checklist

* **Zero API Keys in Repo:** Run `git log -p | grep -E "sk-|gsk_|AIza|Bearer"` before pushing; commit `.env.example` only.
* **ToS & Safety:** Confirm zero scrapers exist in codebase (only official ATS JSON endpoints) and verify `Test Send to Self` lock prevents accidental sends to real founders.
* **Tally Form Inputs Ready:**
* Live Vercel URL + GitHub repo URL (with local `docker compose up` and hosted instructions).
* Public Google Doc link with all 8 required headings + Section 9 (*Beyond the product*).
* Short-form Tally summary metrics (exact startup count, live job count, verification hit rate on 10-founder sample, and verified cost per 1,000).