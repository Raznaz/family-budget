# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Family Budget: personal/family budget tracker. Categories (INCOME/EXPENSE), transactions (amount, date, note), monthly summaries of spending. Authentication is planned (email + password, JWT in an httpOnly cookie) but not implemented yet. Users have one currency each (`User.currency`, default `RUB`).

## Stack and layout

npm workspaces monorepo (Node 24, see `.nvmrc`):

- `apps/web` — Next.js 16 (App Router), React 19, Tailwind CSS 4, TanStack Query, react-hook-form + zod.
- `apps/api` — Nest.js 12, Prisma 7 with the `pg` driver adapter, PostgreSQL 17 via `docker-compose.yml`. Swagger at `/api/docs`, global prefix `/api`.

**Before writing Next.js code, read the relevant guide in `apps/web/node_modules/next/dist/docs/`** — `apps/web/AGENTS.md` says this version has breaking changes versus training data.

## Commands

Run from the repo root unless noted. Dependencies are installed (`npm install`); Postgres runs via `npm run db:up`.

- `npm run dev` — API (`nest start --watch`, port 4000) and web (`next dev`, port 3000) in parallel.
- `npm run build` — all workspaces. API build runs `prisma generate` first.
- `npm run lint` — ESLint in `apps/web` (only workspace with lint).
- `npm test` — Jest in `apps/api` (only workspace with tests so far).
- Single API test: `npm test -w apps/api -- <pattern>` (matches file path); or by name: `npm test -w apps/api -- -t "<test name>"`. Test files are `*.spec.ts` under `apps/api/src`.
- `npm run format` / `npm run format:check` — Prettier across the repo.
- `npm run db:up` / `db:down` — start/stop Postgres in Docker.
- `npm run db:migrate -- --name <name>` — create and apply a migration (`prisma migrate dev`).
- `npm run db:generate` — regenerate the Prisma client.
- `npm run db:studio` — Prisma Studio.

Git hooks: husky `pre-commit` runs lint-staged (Prettier on staged files; ESLint --fix on `apps/web` TS/TSX).

## Configuration

- `apps/api/.env` (from `apps/api/.env.example`): `DATABASE_URL`, `PORT`, `CORS_ORIGIN` (required, `getOrThrow`), `JWT_SECRET`, `JWT_EXPIRES_IN`.
- `apps/web/.env.local`: `NEXT_PUBLIC_API_URL` (defaults to `http://localhost:4000/api`).
- Root `.env` holds only the docker-compose Postgres variables.
- `apps/api/prisma.config.ts` loads `dotenv/config` and reads `DATABASE_URL`; Prisma CLI commands need the API `.env` present.

## Backend architecture

- `apps/api/src/main.ts` bootstraps the app: global prefix, `cookieParser`, global `ValidationPipe({ whitelist, transform })`, CORS with `credentials: true`, shutdown hooks, Swagger setup.
- `AppModule` imports `ConfigModule` (global) and `PrismaModule`. `PrismaModule` is `@Global` and exports `PrismaService`, which extends `PrismaClient` and connects/disconnects in lifecycle hooks. Feature modules should inject `PrismaService` rather than creating their own client.
- Prisma client is generated into `apps/api/src/generated/prisma` (gitignored, import from `../generated/prisma/client`). After a fresh clone or schema change, run `npm run db:generate` before building or running tests.
- Schema (`apps/api/prisma/schema.prisma`): `User` → `Category` (unique per user + name + type) → `Transaction`. Money is `Decimal(12,2)`, never floats. `Transaction.categoryId` uses `onDelete: Restrict`, so categories with transactions cannot be deleted silently; users cascade-delete their data. `Transaction.type` must equal `Category.type` — this invariant is meant to be enforced in the service layer, not the DB.
- Migrations live in `apps/api/prisma/migrations`; the first one is `init`.

## Frontend architecture

- App Router under `apps/web/src/app`. `layout.tsx` wraps children in `Providers` (`providers.tsx`, a client component), which creates the TanStack `QueryClient` (default `staleTime` 60s) and mounts the devtools.
- Server state goes through TanStack Query against the Nest API (`NEXT_PUBLIC_API_URL`). Forms use react-hook-form with zod schemas via `@hookform/resolvers`.
- Styling: Tailwind 4 via `@import "tailwindcss"` in `globals.css`; Prettier sorts classes using `prettier-plugin-tailwindcss` with that stylesheet configured.

## Conventions specific to this repo

- Tests are Jest with `ts-jest`, `rootDir: src`, `testRegex: .*\.spec\.ts$` in `apps/api/package.json`.
- TypeScript: `apps/api` uses `module: nodenext` (CommonJS output, no `"type": "module"`); `apps/web` uses `moduleResolution: bundler` with the `@/*` → `src/*` path alias.
- Prettier: single quotes, trailing commas.
