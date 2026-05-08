# ClaimFlow

ClaimFlow is an MVP web app for independent auto insurance adjusters. It supports JWT auth, claim CRUD, S3-compatible uploads, Celery/Redis file processing, OpenAI-assisted vehicle damage analysis, OCR-backed PDF extraction, editable claim review, and PDF/CSV export.

## Stack

- Frontend: React 18, TypeScript, Vite, Tailwind CSS, shadcn-style components, TanStack Query, Zustand, React Hook Form, Zod
- Backend: Python 3.11, FastAPI, FastAPI Users, SQLAlchemy 2.0, Alembic
- Data: PostgreSQL 15
- Queue: Celery + Redis
- Storage: S3 or MinIO
- AI/OCR: GPT-4o, GPT-4o-mini, pytesseract, pdf2image

## Local Setup

1. Copy environment variables:

```bash
cp .env.example .env
```

2. Edit `.env`:

```bash
SECRET_KEY=use-a-long-random-string
OPENAI_API_KEY=sk-...
```

`OPENAI_API_KEY` can be left blank for local workflow testing. In that mode, uploaded files still process through the queue and produce manual-review fallback analysis.

3. Start the full stack:

```bash
docker compose up --build
```

4. Open the app:

- Frontend: http://localhost:5173
- Backend health: http://localhost:8000/health
- API docs: http://localhost:8000/docs
- MinIO console: http://localhost:9001 (`minioadmin` / `minioadmin`)

5. Register a user, create a claim, and upload the files in `samples/`.

## Architecture

```text
Adjuster Browser
    |
    | React/Vite PWA-capable UI
    v
FastAPI API  -----> PostgreSQL 15
    |                    ^
    | create claim/file  |
    v                    |
MinIO/S3 <-------- Celery Worker
    ^              |  |
    |              |  +--> GPT-4o vision damage analysis
    |              |  +--> Tesseract OCR + GPT-4o-mini document extraction
    |              v
    +------ processed JSON, summaries, assessments
```

## Core Workflow

1. Adjuster registers or logs in.
2. Dashboard lists claims and status counts.
3. Adjuster creates a claim with claim number, insured name, and loss date.
4. Adjuster uploads up to 20 damage photos and PDFs.
5. API stores files in MinIO/S3 and queues Celery tasks.
6. Worker classifies files, runs image/document processing, saves structured results, and aggregates claim summary and cost.
7. Adjuster reviews/edit fields, marks the claim complete, and exports PDF or CSV.

## Database Migrations

Migrations are in `backend/alembic/versions`. The backend Docker command runs:

```bash
alembic upgrade head
```

For manual backend work:

```bash
cd backend
alembic upgrade head
uvicorn app.main:app --reload
```

## API Highlights

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/forgot-password`
- `GET /auth/me`
- `GET /claims`
- `POST /claims`
- `GET /claims/{id}`
- `PUT /claims/{id}`
- `DELETE /claims/{id}`
- `POST /claims/{id}/upload`
- `POST /claims/{id}/submit-for-processing`
- `GET /claims/{id}/export/pdf`
- `GET /claims/{id}/export/csv`
- `GET /dashboard/stats`

## Sample Data

The `samples/` directory includes three synthetic PNG damage photos and one sample police report PDF for manual happy-path testing.

Suggested test pass:

1. Create three claims.
2. Upload one or more sample damage PNGs to each claim.
3. Upload `sample_police_report.pdf` to at least one claim.
4. Confirm statuses move from pending/processing to completed/review.
5. Edit claim fields, mark complete, export PDF and CSV.

## OpenAI Cost Estimate

As of May 4, 2026, OpenAI model docs list GPT-4o at $2.50 per 1M input tokens and $10.00 per 1M output tokens, and GPT-4o-mini at $0.15 per 1M input tokens and $0.60 per 1M output tokens:

- GPT-4o model pricing: https://platform.openai.com/docs/models/gpt-4o
- GPT-4o-mini model pricing: https://platform.openai.com/docs/models/gpt-4o-mini

Approximate usage assumption per 100 claims:

- 8 damage photos per claim, analyzed by GPT-4o
- 2 PDFs per claim, summarized/extracted by GPT-4o-mini
- About 2,000 input tokens and 350 output tokens per photo
- About 3,000 input tokens and 500 output tokens per document

Estimated OpenAI spend per 100 claims: about `$7`, with a practical planning range of `$6-$12` depending on image detail, prompt overhead, and document length.

## Deployment Notes

- `backend/Dockerfile` runs migrations before starting Uvicorn.
- `frontend/Dockerfile` builds a static Vite bundle and serves it with Nginx.
- `render.yaml` and `railway.json` provide starter deployment config.
- Production deployments need managed PostgreSQL, Redis, S3 credentials, `SECRET_KEY`, `OPENAI_API_KEY`, and `FRONTEND_URL`.

