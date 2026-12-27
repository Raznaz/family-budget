# CLAUDE.md — apps/web

Frontend of Family Budget. Repo-wide rules (commits, root commands) are in the root `CLAUDE.md`.

@AGENTS.md

Stack: Next.js 16 (App Router), React 19, Tailwind CSS 4, TanStack Query, react-hook-form + zod, `lucide-react`.

## Done when

`npm run lint` and `npm run build -w apps/web` pass, and the FSD import rules below hold. A UI change is also seen in the browser at desktop and phone width; if no browser is available, say it was not checked visually.

## Commands

Run from the repo root.

- `npm run dev -w apps/web` — `next dev`, port 3000 (needs the API for data).
- `npm run build -w apps/web` — production build.
- `npm run lint` — ESLint (only this workspace has lint).
- `npm test -w apps/web` — Vitest + Testing Library (jsdom). Tests are `*.test.ts(x)` next to the code.

## Configuration

- `.env.local`: `API_URL` (server-side only, defaults to `http://localhost:4000`): where Next rewrites `/api/*` to. The browser never calls the API origin directly.

## Data and auth

- Server state goes through TanStack Query. `src/app/providers.tsx` creates the `QueryClient` (`staleTime` 60s, no retry on 4xx) and mounts the devtools.
- All calls use `api()` from `src/shared/api` (same-origin `/api/*`, proxied by `rewrites` in `next.config.ts`, so the auth cookie is first-party). It throws `ApiError` with the HTTP status.
- A 401 from any query or mutation runs `redirectToLogin()`, which calls `/auth/logout` first to drop a stale cookie and avoid a redirect loop with `proxy.ts`.
- `src/proxy.ts` (Next 16 replacement for middleware) only checks that the `access_token` cookie exists: no cookie → `/login`; cookie on `/login`/`/register` → `/`. Real verification happens in the API.
- Forms use react-hook-form with zod schemas via `@hookform/resolvers`.

## Screens

Screens live in the `(app)` route group inside `AppShell` (sidebar on desktop, bottom nav on phone). The dashboard shows the real month by category, opens one expense category and adds transactions in a dialog (`features/add-transaction`); its ring chart is the next stage. Transaction list and stats still render `shared/demo` (`ROADMAP.md` phases 3–4).

UI design reference: `docs/design/DESIGN.md` at the repo root (tokens, layout, screen mockups). Read it before UI work; features it lists as outside `ROADMAP.md` need a decision first.

## Structure: Feature-Sliced Design

Layers top to bottom: `app` → `views` → `widgets` → `features` → `entities` → `shared`. A module imports only from layers below it, never sideways from another slice of its own layer, and only through the slice's `index.ts` (public API). No linter enforces this. Check layer direction in the imports you add; for imports that bypass `index.ts`, run from the repo root: `rg "@/(features|entities|widgets|views)/[^/'\"]+/[^'\"]+" apps/web/src`.

- `src/app` is Next routing plus the app layer (`providers.tsx`, `globals.css`): `page.tsx`/`layout.tsx` stay thin, one import from `views`/`features`/`widgets`, plus route-only things (`metadata`, `searchParams`). `src/proxy.ts` stays in `src` root.
- The pages layer is named `views`, not `pages`: Next treats `src/pages` as the Pages Router. One slice per screen.
- Mutations live in the feature, not the entity: entities only read server data.

New code: a screen → `views/<name>`; a user action with a form or mutation → `features/<verb-noun>`; server data and its types → `entities/<noun>`; no domain knowledge → `shared`.

## Styling and TypeScript

- Tailwind 4 via `@import "tailwindcss"` in `globals.css`; Prettier sorts classes using `prettier-plugin-tailwindcss` with that stylesheet configured.
- `moduleResolution: bundler` with the `@/*` → `src/*` path alias.
