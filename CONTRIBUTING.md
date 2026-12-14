# Contributing

## Setup

```bash
cp .env.example .env
npm install
npm run db:dev      # PGlite wire server on 127.0.0.1:5432 — keep it running
npm run db:migrate
npm run db:seed
npm run dev
```

Sign in with `amina@oryxchat.dev` / `OryxDemo!234`.

## Before opening a pull request

Every one of these must pass; they are the same gates CI runs.

```bash
npm run typecheck        # tsc --noEmit
npx next lint            # eslint, zero warnings allowed
npm run build            # next build (also enforces lint + types)
npx vitest run           # unit + integration + socket
node --import tsx scripts/check-routes.ts   # docs/routes.md ↔ app/ must agree
BASE=http://127.0.0.1:3000 node --import tsx scripts/smoke.ts
BASE=http://127.0.0.1:3000 node --import tsx scripts/check-pages.ts
```

## Conventions

* **TypeScript everywhere**, `strict` on. No `any` in new code unless it is at an unavoidable boundary and
  carries a comment explaining why.
* **Data access** lives in `lib/services/*`, uses the `pg` pool from `lib/db`, and always binds values with
  `$1, $2, …`. Never interpolate user input into SQL. Column names that must be dynamic come from a
  hard-coded allowlist (see `PRIVACY_COLUMNS`, `setPermissions`).
* **Validation** belongs in `lib/validation/schemas.ts` and is applied in the route via
  `withApi({ body: schema })`. The client reuses the same shape, so the two never drift.
* **Route handlers** use `withApi` so they get the error envelope, rate limiting, session resolution and
  same-origin checks. Return `ok()`, `created()`, `noContent()` — never a bare `Response` unless you need
  custom headers (cookies, downloads).
* **Pages** are React Server Components by default; add `'use client'` only for interactivity. Reads happen
  in the RSC, mutations go through the REST API so the same rules apply to every client.
* **New routes** must be added to `docs/routes.md`, or `scripts/check-routes.ts` will fail.
* **Design system**: use tokens from `app/globals.css` and primitives from `components/ui`, not ad-hoc colours.

## Adding a database change

1. Add a new numbered file to `lib/db/migrations/` (never edit an applied one).
2. Apply it with `npm run db:migrate`.
3. Update `docs/database.md`.
4. Add or extend a test in `tests/integration` that reads the new column back.

## Honesty rules for this project

* Do not mark a feature complete in `docs/feature-status.md` unless you executed its happy path **and** a
  failure path.
* Do not add a button that has no handler, a claim of end-to-end encryption, or an invented provider
  integration. Unavailable capabilities are shown as `ComingSoon` with an honest note.
* Demo data must remain obviously fictional.
