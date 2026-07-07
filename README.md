# Ticket Tracker

A Kanban-style ticket tracker, built as a three-tier single-page application.

- **web** — React SPA (Vite), served by nginx, which also proxies `/api`.
- **api** — NestJS HTTP API (all business logic and validation).
- **db** — PostgreSQL 16 (all persistent data; schema via migrations).
- **mailpit** — development SMTP sink for email verification (dev only).

## Prerequisites

Only **Docker** with Docker Compose v2. No host-installed Node, database, or
other runtime is required. Runs on a clean Windows, macOS, or Linux machine.

## Run

From the repository root:

```bash
docker compose up --build
```

Then open:

- App: http://localhost:8080
- Verification inbox (dev): http://localhost:8025

The default configuration needs no `.env`. On first start the API runs database
migrations automatically. **A fresh database contains only schema and migration
metadata — no users, teams, epics, tickets, or comments.** Create all data
through the app UI or API.

## Features

- **Authentication** — email + password sign-up (min 8 chars, hashed with
  Argon2id), email verification via SMTP (24h single-use links, resend), login
  / logout. Unverified accounts cannot use the app. Session is an HTTP-only
  cookie (JWT); no tokens in URLs except the single-use verification token.
- **Teams** — list / create / rename / delete. Names unique case-insensitively.
  A team with tickets or epics cannot be deleted (HTTP 409).
- **Epics** — belong to one team (fixed at creation). Create / edit / delete.
  An epic referenced by tickets cannot be deleted (HTTP 409).
- **Tickets** — type (bug/feature/fix), five workflow states, optional epic
  (must be same team — enforced server-side), title, body, timestamps, author.
  `modified_at` advances only on a real change; adding a comment never touches
  it. Deleting a ticket removes its comments.
- **Comments** — added by authenticated users, shown oldest-first, immutable.
- **Kanban board** — five state columns, drag-and-drop between any columns with
  immediate persistence and revert-on-failure, cards ordered by most recently
  modified, filtering by type and epic plus case-insensitive title search
  (AND logic).

## Configuration

All configuration is via environment variables (see `.env.example`). Notable:

- `JWT_SECRET` — signs the session cookie. Change it for anything real.
- `SMTP_*` — email delivery. Defaults to the bundled Mailpit inbox. To use the
  required relay, set `SMTP_HOST=relay1.dataart.com` (plus port/credentials).
- `VERIFICATION_TOKEN_TTL_HOURS` — verification link lifetime (default 24).

No secrets are committed; `.env` is git-ignored.

## Tests

Backend (Jest, no database required — service business logic):

```bash
cd backend && npm install && npm test
```

Covers the ticket business flow (create, `modified_at` change semantics,
same-team epic enforcement) and the team non-empty-delete 409 rule.

Frontend (Vitest + Testing Library — UI flow):

```bash
cd frontend && npm install && npm test
```

Covers the login flow (submitting credentials, error handling).

## Project layout

```
.
├── docker-compose.yml
├── .env.example
├── backend/                NestJS API
│   └── src/
│       ├── entities/           TypeORM entities (full data model)
│       ├── database/           DataSource + migrations
│       ├── auth/               sign-up / login / verify / resend
│       ├── teams/ epics/ tickets/ comments/
│       ├── mail/               SMTP (nodemailer)
│       └── health/             health + readiness endpoints
└── frontend/               React SPA (Vite)
    └── src/
        ├── pages/  components/
        ├── api.ts  labels.ts  AuthContext.tsx
        └── theme.css
```

## API overview

All endpoints are under `/api` and require authentication except the auth
endpoints below.

- `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`,
  `POST /auth/verify?token=…`, `POST /auth/resend-verification`, `GET /auth/me`
- `GET/POST /teams`, `PATCH/DELETE /teams/:id`
- `GET/POST /epics` (`?teamId=`), `PATCH/DELETE /epics/:id`
- `GET/POST /tickets` (`?teamId=&type=&epicId=&q=`), `GET/PATCH/DELETE /tickets/:id`
- `GET/POST /tickets/:ticketId/comments`

Timestamps are ISO-8601 UTC. Conflicts (non-empty team/epic delete) return 409;
validation errors return 400; missing records 404; auth failures 401.

## Local development (optional, without Docker)

```bash
# API (needs a local Postgres; set DB_* env vars)
cd backend && npm install && npm run migration:run && npm run start:dev
# Web (separate terminal)
cd frontend && npm install && npm run dev
```
The Vite dev server proxies `/api` to `http://localhost:3000`.
