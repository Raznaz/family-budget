# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository. It holds what applies to the whole repo; app-specific guidance lives next to the code:

- `apps/api/CLAUDE.md` — backend: commands, configuration, architecture, schema, tests.
- `apps/web/CLAUDE.md` — frontend: commands, configuration, architecture, FSD rules, styling.

Read the one for the app you are about to change.

## Project

Family Budget: personal/family budget tracker. Categories (INCOME/EXPENSE), transactions (amount, date, note), monthly summaries of spending. Authentication is email + password with a JWT in an httpOnly `access_token` cookie. Users have one currency each (`User.currency`, default `UAH`). Work is tracked phase by phase in `ROADMAP.md` (one phase = one OpenSpec change = one PR).

## Stack and layout

npm workspaces monorepo (Node 24, see `.nvmrc`):

- `apps/web` — Next.js frontend, port 3000.
- `apps/api` — Nest.js API, port 4000, global prefix `/api`; PostgreSQL via `docker-compose.yml`.

The browser only talks to the web origin: Next rewrites `/api/*` to the API, so the auth cookie is first-party.

## Commands

Run from the repo root.

- `npm run db:up` / `db:down` — start/stop Postgres in Docker. Its variables are in the root `.env`, which holds nothing else.
- `npm run dev` — API and web in parallel.
- `npm run build` — all workspaces.
- `npm run format` / `npm run format:check` — Prettier across the repo (single quotes, trailing commas).

Git hooks: husky `pre-commit` runs lint-staged (Prettier on staged files; ESLint --fix on `apps/web` TS/TSX), then `npm test` (unit tests of both apps; e2e is run manually).

## Commits

Use the `/git-commit` skill. Rules:

- Conventional Commits in English: `<type>(<scope>): <imperative description>`, under 72 chars. Scopes: `api`, `web`, `openspec`, `design`; no scope for repo-wide changes.
- No `Co-Authored-By` or other attribution lines in commits.
- One logical change per commit, so each can be reviewed and reverted on its own; split mixed changes (code, docs, tooling).
- Stage explicit paths (no `git add -A`/`.`), so local files and secrets such as `.env*` never get in.
- Never commit on `main`: it changes only through PRs. One phase = one branch. Never skip hooks; fix what they report. Push only when asked.

## Git workflow (GitHub Flow)

- `main` is always working; all changes go through a pull request, never directly.
- Every new feature, fix or refactor gets its own short-lived branch before the first edit, named `<type>/<kebab-description>` (`feat/`, `fix/`, `refactor/`, `docs/`, `chore/`). Frontend work for a feature goes in its own branch, separate from the API branch (e.g. `feat/transactions-web`).
- Branch off up-to-date `main`. If the work needs an unmerged PR, branch off that PR's branch and retarget the new PR to `main` once the base is merged.
- One branch = one PR = one phase from `ROADMAP.md`; merge after review, then delete the branch.
