# Review instructions

What to flag in a pull request and how. Project rules live in `CLAUDE.md`, `apps/api/CLAUDE.md` and `apps/web/CLAUDE.md`; this file only changes review behavior.

## Severity

**Important** — would break behavior, leak or lose data, or block a rollback:

- A Prisma query or command not scoped by the session user's `id`, or another user's resource answering anything but 404.
- A route marked `@Public()` without a reason to be, or a `User` returned without `toPublicUser`.
- Money handled as a JS float, or an amount leaving the API as a number.
- `userId` or `Transaction.type` accepted from the client.
- Request input that reaches a service without DTO validation.
- A schema change without a migration, or a migration that drops or rewrites existing data with no way to keep it.
- An edit to a migration that is already on `main`.
- A secret, token or `.env` value in code, logs or committed files.
- Weakened auth: the `access_token` cookie loses `httpOnly`, `sameSite` or `secure`, the token becomes readable by web code, JWT verification accepts other algorithms or expired tokens, passwords are not hashed with argon2, or `register`/`login` lose their rate limit.
- `login` or `register` answering differently, in message or timing, in a way that newly reveals whether an email is registered.
- A `GET` route that changes data (`sameSite: lax` does not protect it from CSRF).
- Raw SQL built from input, `dangerouslySetInnerHTML` with user data, a redirect to a URL taken from input, or a wider CORS origin.

Everything else is **Nit** at most. Style and naming preferences are never Important.

## Anti-patterns

Report a real anti-pattern even when no rule above names it: name it, show the `file:line`, say what it will cost here and how to fix it. Real means a concrete consequence in this codebase, not a preference or a textbook ideal. Mark it Important if it meets the Severity bar, otherwise Nit. Unlike other findings, one that predates the pull request is still worth reporting when the change builds on it: list it separately as pre-existing.

## Regressions

A broken existing behavior is Important. For every changed or removed function, DTO, route, response field, schema column or shared component:

- Find its callers, including across `apps/api` and `apps/web`, and check they still hold.
- Treat a changed status code, response shape, default or validation rule as breaking unless the pull request says it is intended.
- Flag a test that was deleted, skipped or loosened to make the change pass.

## Also check

- Changed API behavior has an e2e test, including the failure case (401, 404, 409, validation).
- A module reads another module's data through `QueryBus` and changes it through `CommandBus`, not by importing its service or querying its tables.
- New web imports follow the FSD layer direction and go through the slice's `index.ts`. No linter enforces this.
- User-facing UI states: loading, error and empty are handled; controls are keyboard reachable and labelled.
- The change matches its OpenSpec change and `ROADMAP.md` phase; flag behavior added outside that scope.
- Docs that the change makes false (`CLAUDE.md`, `README.md`, `.env.example`).

## Reporting

- Report only problems this pull request introduces or makes worse. The one exception is under Anti-patterns.
- Each finding names `file:line`, the input or state that triggers it, and what goes wrong. If you cannot show that from the code, leave it out.
- At most five nits; say how many more there were.
- On a re-review, report new Important findings only.
- If nothing is Important, say so in the first line of the summary.

## Skip

- Formatting and anything Prettier or ESLint would fix.
- `package-lock.json`, generated Prisma client, `openspec/changes/archive/`.
- Missing web tests: the web app has no test setup yet.
- Demo data in `shared/demo` that `ROADMAP.md` schedules for a later phase.
- Household or multi-tenant support: out of scope for the MVP.

## Checklist

End the review summary with this list. Mark each item `OK`, `FAIL` (with the finding) or `N/A`. Mark `OK` only for what you actually checked; otherwise write `NOT CHECKED` and why.

- [ ] Security: data isolation, auth and cookie, input validation, secrets
- [ ] Regressions: callers of changed code, API contract, existing tests
- [ ] Data: money types, migrations, no data loss
- [ ] Tests: e2e for changed API behavior
- [ ] Architecture: CQRS module boundaries, FSD imports
- [ ] UI: loading, error and empty states, accessibility
- [ ] Scope and docs: OpenSpec change, `ROADMAP.md`, `CLAUDE.md`, `README.md`, `.env.example`
