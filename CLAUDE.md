# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Family Budget: personal/family budget tracker. Categories (INCOME/EXPENSE), transactions (amount, date, note), monthly summaries of spending. Authentication is email + password with a JWT in an httpOnly `access_token` cookie. Work is tracked phase by phase in `ROADMAP.md` (one phase = one OpenSpec change = one PR). Users have one currency each (`User.currency`, default `UAH`). Supported currencies live in one list, `apps/api/src/currencies/currencies.constants.ts`, exposed by `GET /api/currencies`; adding one is a one-line change, no migration.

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
- `npm test` — Jest unit tests in `apps/api` (only workspace with tests so far).
- `npm run test:e2e -w apps/api` — e2e (supertest) against a real Postgres. Needs `npm run db:up`; it creates and migrates `<DATABASE name>_test` on the same server automatically.
- Single API test: `npm test -w apps/api -- <pattern>` (matches file path); or by name: `npm test -w apps/api -- -t "<test name>"`. Unit tests are `*.spec.ts` under `apps/api/src`; e2e tests are `*.e2e-spec.ts` under `apps/api/test`.
- `npm run format` / `npm run format:check` — Prettier across the repo.
- `npm run db:up` / `db:down` — start/stop Postgres in Docker.
- `npm run db:migrate -- --name <name>` — create and apply a migration (`prisma migrate dev`).
- `npm run db:generate` — regenerate the Prisma client.
- `npm run db:studio` — Prisma Studio.

Git hooks: husky `pre-commit` runs lint-staged (Prettier on staged files; ESLint --fix on `apps/web` TS/TSX).

## Commits

Use the `/git-commit` skill. Rules:

- Conventional Commits in English: `<type>(<scope>): <imperative description>`, under 72 chars. Scopes: `api`, `web`, `openspec`, `design`; no scope for repo-wide changes.
- No `Co-Authored-By` or other attribution lines in commits.
- One logical change per commit; split mixed changes (code, docs, tooling).
- Stage explicit paths only (no `git add -A`/`.`); never commit `.env*` or other secrets.
- Never commit on `main`; one phase = one branch. Never skip hooks, never push unless asked.

## Git workflow (GitHub Flow)

- `main` is always working; all changes go through a pull request, never directly.
- Every new feature, fix or refactor gets its own short-lived branch before the first edit, named `<type>/<kebab-description>` (`feat/`, `fix/`, `refactor/`, `docs/`, `chore/`). Frontend work for a feature goes in its own branch, separate from the API branch (e.g. `feat/transactions-web`).
- Branch off up-to-date `main`. If the work needs an unmerged PR, branch off that PR's branch and retarget the new PR to `main` once the base is merged.
- One branch = one PR = one phase from `ROADMAP.md`; merge after review, then delete the branch.

## Configuration

- `apps/api/.env` (from `apps/api/.env.example`): `DATABASE_URL`, `PORT`, `CORS_ORIGIN` (required, `getOrThrow`), `JWT_SECRET`, `JWT_EXPIRES_IN`.
- `apps/web/.env.local`: `API_URL` (server-side only, defaults to `http://localhost:4000`): where Next rewrites `/api/*` to. The browser never calls the API origin directly.
- Root `.env` holds only the docker-compose Postgres variables.
- `apps/api/prisma.config.ts` loads `dotenv/config` and reads `DATABASE_URL`; Prisma CLI commands need the API `.env` present.

## Backend architecture

- `apps/api/src/main.ts` bootstraps the app: `configureApp()` (`app.setup.ts`: global prefix, `cookieParser`, global `ValidationPipe({ whitelist, transform })`, shared with e2e tests), CORS with `credentials: true`, shutdown hooks, Swagger setup.
- `AppModule` imports `ConfigModule` (global), `CqrsModule`, `PrismaModule`, `UsersModule`, `AuthModule`, `CategoriesModule` and `CurrenciesModule`, and registers `PrismaExceptionFilter` globally (P2002/P2003 → 409, P2025 → 404; do not catch these per-service).
- Auth (`src/auth`, `src/users`): `JwtAuthGuard` is global (`APP_GUARD`), so every route needs a session unless marked `@Public()` (`src/common`). Use `@CurrentUser()` for the `{ id, email, name, currency }` of the session owner and scope every query by `user.id`; other users' resources must answer 404. Never return a `User` directly: use `toPublicUser`. `register`/`login` are rate-limited (10/min per IP) with `ThrottlerGuard`.
- Modules talk to each other through CQRS (`@nestjs/cqrs`, `CqrsModule.forRoot()` in `AppModule`), not by importing each other's services. A module owns its tables; other modules read via `QueryBus` and change data via `CommandBus`. Inside a module: `commands/` and `queries/`, each class (`extends Command<T>` / `Query<T>`, so `execute()` is typed) with its handler in the same file; handlers are thin wrappers over the module's service and are listed in the module's `providers`. The service is not exported. Calling your own service directly from your own controller is fine. Example: `auth` uses `CreateUserCommand`, `FindUserByEmailQuery`, `FindUserByIdQuery` from `users`. Events: `users` publishes `UserCreatedEvent` (`users/events/`) from `CreateUserHandler`; `categories` subscribes and creates the starter set. Subscribers run on their own and a failure is only logged, so it never fails the publisher; make them idempotent.
- Categories (`src/categories`): CRUD at `/api/categories` (`type` fixed at creation, name 1–30 chars, duplicate `(user, name, type)` → 409, deleting a category with transactions → 409). `Category.icon` is a key from `CATEGORY_ICONS` and `color` a hex from `CATEGORY_COLORS` (`categories.constants.ts`, served by `GET /api/categories/options`); adding either is a one-line change, no migration. `DEFAULT_CATEGORIES` (8 expense, 2 income) is created for each new user.
- `PrismaModule` is `@Global` and exports `PrismaService`, which extends `PrismaClient` and connects/disconnects in lifecycle hooks. Feature modules should inject `PrismaService` rather than creating their own client.
- Prisma client is generated into `apps/api/src/generated/prisma` (gitignored, import from `../generated/prisma/client`). After a fresh clone or schema change, run `npm run db:generate` before building or running tests.
- Schema (`apps/api/prisma/schema.prisma`): `User` → `Category` (unique per user + name + type) → `Transaction`. Money is `Decimal(12,2)`, never floats. `Transaction.categoryId` uses `onDelete: Restrict`, so categories with transactions cannot be deleted silently; users cascade-delete their data. `Transaction.type` must equal `Category.type` — this invariant is meant to be enforced in the service layer, not the DB.
- Nest 12 packages are ESM-only: Jest runs with `NODE_OPTIONS=--experimental-vm-modules` (set in the package scripts) and a `moduleNameMapper` that strips `.js` from relative imports (generated Prisma client).
- Migrations live in `apps/api/prisma/migrations`; the first one is `init`.

## Frontend architecture

- App Router under `apps/web/src/app`. `layout.tsx` wraps children in `Providers` (`providers.tsx`, a client component), which creates the TanStack `QueryClient` (default `staleTime` 60s) and mounts the devtools.
- Server state goes through TanStack Query. All calls use `api()` from `src/shared/api` (same-origin `/api/*`, proxied to Nest by `rewrites` in `next.config.ts`, so the auth cookie is first-party). A 401 on an app page runs `redirectToLogin()`, which calls `/auth/logout` first to drop a stale cookie and avoid a redirect loop with `proxy.ts`.
- `src/proxy.ts` (Next 16 replacement for middleware) only checks that the `access_token` cookie exists: no cookie → `/login`; cookie on `/login`/`/register` → `/`. Real verification happens in the API. Forms use react-hook-form with zod schemas via `@hookform/resolvers`.
- Screens live in the `(app)` route group (`/`, `/transactions`, `/transactions/new`, `/categories`, `/stats`) inside `AppShell` (sidebar on desktop, bottom nav on phone). `/categories` and the group picker on the add form use real data (`entities/category`, icons from `lucide-react` via `icons.tsx`); the other screens still render `shared/demo` until the transactions and summary phases land.
- UI design reference: `docs/design/DESIGN.md` (tokens, layout, screen mockups). Read it before UI work; features it lists as outside `ROADMAP.md` need a decision first.
- Structure is Feature-Sliced Design, layers top to bottom: `app` → `views` → `widgets` → `features` → `entities` → `shared`. A module imports only from layers below it, never sideways from another slice of its own layer, and only through the slice's `index.ts` (public API). No linter enforces this, so check by hand (`rg "@/(features|entities|widgets|views)/[^/'\"]+/[^'\"]+" apps/web/src`).
  - `src/app` is Next routing plus the app layer (`providers.tsx`, `globals.css`): `page.tsx`/`layout.tsx` stay thin, one import from `views`/`features`/`widgets`, plus route-only things (`metadata`, `searchParams`). `src/proxy.ts` stays in `src` root.
  - The pages layer is named `views`, not `pages`: Next treats `src/pages` as the Pages Router. One slice per screen (`dashboard`, `transactions`, `categories`, `stats`).
  - `widgets/app-shell`: sidebar and bottom nav. `features/`: user actions (`auth-by-email`, `logout`, `switch-currency`, `manage-category`, `add-transaction`), each with its hooks (mutations), zod schemas and UI. `entities/`: `user` (`useMe`, `setMe`) and `category` (queries, `CategoryBadge`); mutations live in the feature, not the entity. `shared/`: `api` (`api()`, `ApiError`), `lib` (money, month), `ui` (Card, buttons, `MonthSwitcher`), `demo` (placeholder data, deleted in the monthly-summary phase).
  - New code: a screen → `views/<name>`; a user action with a form or mutation → `features/<verb-noun>`; server data and its types → `entities/<noun>`; no domain knowledge → `shared`.
- Styling: Tailwind 4 via `@import "tailwindcss"` in `globals.css`; Prettier sorts classes using `prettier-plugin-tailwindcss` with that stylesheet configured.

## Conventions specific to this repo

- Tests are Jest with `ts-jest`: unit config in `apps/api/package.json` (`rootDir: src`, `*.spec.ts`), e2e config in `apps/api/test/jest-e2e.json` (`*.e2e-spec.ts`, run in band on a shared test DB; `createTestApp`/`resetDb` in `test/utils.ts`).
- TypeScript: `apps/api` uses `module: nodenext` (CommonJS output, no `"type": "module"`); `apps/web` uses `moduleResolution: bundler` with the `@/*` → `src/*` path alias.
- Prettier: single quotes, trailing commas.
