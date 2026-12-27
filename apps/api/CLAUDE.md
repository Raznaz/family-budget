# CLAUDE.md — apps/api

Backend of Family Budget. Repo-wide rules (commits, root commands) are in the root `CLAUDE.md`.

Stack: Nest.js 12, Prisma 7 with the `pg` driver adapter, PostgreSQL 17. Swagger at `/api/docs`.

## Done when

For code changes: `npm test`, `npm run test:e2e -w apps/api`, `npm run lint -w apps/api` and `npm run build -w apps/api` pass. A change in API behavior has an e2e test for it. If a check could not run (for example, no Postgres), say so.

## Commands

Run from the repo root. Postgres must be up for migrations and e2e (`npm run db:up`).

- `npm run dev -w apps/api` — `nest start --watch`, port 4000.
- `npm run build -w apps/api` — `prisma generate`, then `nest build`.
- `npm run lint -w apps/api` — ESLint with type information (run `npm run db:generate` first on a fresh clone).
- `npm test` — Jest unit tests.
- `npm run test:e2e -w apps/api` — e2e (supertest) against a real Postgres; creates and migrates `<DATABASE name>_test` on the same server automatically.
- Single test: `npm test -w apps/api -- <pattern>` (matches file path), or by name: `npm test -w apps/api -- -t "<test name>"`.
- `npm run db:migrate -- --name <name>` — create and apply a migration (`prisma migrate dev`).
- `npm run db:generate` — regenerate the Prisma client.
- `npm run db:studio` — Prisma Studio.

## Configuration

- `.env` (from `.env.example`): `DATABASE_URL`, `PORT`, `CORS_ORIGIN` (required, `getOrThrow`), `JWT_SECRET`, `JWT_EXPIRES_IN`.
- `prisma.config.ts` loads `dotenv/config` and reads `DATABASE_URL`, so Prisma CLI commands need `.env` present.

## Architecture

- `src/main.ts` bootstraps the app: `configureApp()` (`app.setup.ts`: global prefix, `cookieParser`, global `ValidationPipe({ whitelist, transform })`, shared with e2e tests), CORS with `credentials: true`, shutdown hooks, Swagger setup.
- `PrismaExceptionFilter` is global (P2002/P2003 → 409, P2025 → 404), so services do not catch these, except to give a more specific message, as `CategoriesService.remove` does.
- `PrismaModule` is `@Global` and exports `PrismaService`, which extends `PrismaClient` and connects/disconnects in lifecycle hooks. Inject it instead of creating a client, so there is one connection lifecycle.

### Module boundaries (CQRS)

- A module owns its tables. Other modules read them via `QueryBus` and change them via `CommandBus` (`@nestjs/cqrs`) instead of importing its services, so each module's rules stay in one place.
- Inside a module: `commands/` and `queries/`, each class (`extends Command<T>` / `Query<T>`, so `execute()` is typed) with its handler in the same file. Handlers are thin wrappers over the module's service and are listed in the module's `providers`. The service is not exported. Calling your own service directly from your own controller is fine.
- Example to copy: `transactions` reads categories with `FindCategoriesQuery`.
- Events: `users` publishes `UserCreatedEvent` (`users/events/`) from `CreateUserHandler`; `categories` subscribes and creates the starter set. Subscribers run on their own and a failure is only logged, so it never fails the publisher; make them idempotent.

## Domain

- **Auth** (`src/auth`, `src/users`): `JwtAuthGuard` is global (`APP_GUARD`), so every route needs a session unless marked `@Public()` (`src/common`). Use `@CurrentUser()` for the `{ id, email, name, currency }` of the session owner and scope every query by `user.id`; other users' resources must answer 404. Never return a `User` directly: use `toPublicUser`. `register`/`login` are rate-limited (10/min per IP) with `ThrottlerGuard`.
- **Currencies**: the one list of supported currencies is `src/currencies/currencies.constants.ts`, served by `GET /api/currencies`; adding one is a one-line change, no migration. A user changes theirs with `PATCH /api/users/me/currency` (amounts are not converted).
- **Categories** (`src/categories`): CRUD at `/api/categories` (`type` fixed at creation, name 1–30 chars, duplicate `(user, name, type)` → 409, deleting a category with transactions → 409). `Category.icon` is a key from `CATEGORY_ICONS` and `color` a hex from `CATEGORY_COLORS` (`categories.constants.ts`, served by `GET /api/categories/options`); adding either is a one-line change, no migration. `DEFAULT_CATEGORIES` (8 expense, 2 income) is created for each new user.
- **Transactions** (`src/transactions`): CRUD and a monthly summary at `/api/transactions`. `type` comes from the category, never from the client, so the two cannot disagree; an update may only move to a category of the same type (else 409). `date` is `YYYY-MM-DD`, not later than today in UTC+14, so a client's own today always passes. Amounts go out as strings with two decimals, to avoid float rounding.

## Database

- Schema (`prisma/schema.prisma`): `User` → `Category` (unique per user + name + type) → `Transaction`. Money is `Decimal(12,2)`, never floats.
- `Transaction.categoryId` uses `onDelete: Restrict`, so categories with transactions cannot be deleted silently; users cascade-delete their data.
- `Transaction.type` must equal `Category.type` — enforced in the service layer, not the DB.
- Migrations live in `prisma/migrations`; the first one is `init`.
- The Prisma client is generated into `src/generated/prisma` (gitignored, import from `../generated/prisma/client`). After a fresh clone or schema change, run `npm run db:generate` before building or running tests.

## Tests and TypeScript

- Jest with `ts-jest`. Unit: `*.spec.ts` under `src`, config in `package.json`. E2e: `*.e2e-spec.ts` under `test`, config in `test/jest-e2e.json`, run in band on a shared test DB; `createTestApp`/`resetDb` are in `test/utils.ts`.
- `module: nodenext` with CommonJS output (no `"type": "module"`). Nest 12 packages are ESM-only: Jest runs with `NODE_OPTIONS=--experimental-vm-modules` (set in the package scripts) and a `moduleNameMapper` that strips `.js` from relative imports (generated Prisma client).
