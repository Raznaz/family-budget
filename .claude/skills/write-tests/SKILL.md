---
name: write-tests
description: Use when the user types /write-tests <path> or asks to write tests for a specific source file.
argument-hint: <path to source file>
---

# Write tests for a file

Target: `$ARGUMENTS`

Stop and say why if the path is empty, does not exist, is outside `apps/api/src` and `apps/web/src`, is generated code, or is itself a test.

**Never change source code.** Only test files (and, for the first web test, the test setup below). Write the tests right away, without asking to approve the case list.

## 1. Read

The target, what it imports, who uses it, the app's `CLAUDE.md`, any existing tests for it, and the nearest similar test to copy its style. Extend an existing test file; do not duplicate its cases.

## 2. Choose cases

Test behavior through the public interface, not implementation details. Cover the success path, each error branch, boundary values, and access rules (another user's data). Take expected values from the intended behavior (JSDoc, DTO rules, `openspec/specs`), not from whatever the code returns now. Skip files with no behavior (modules, types, re-exports, constants without invariants) and say so.

## 3. Write

### API (`apps/api`)

| Target                                                   | Test                                                                                                       |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| service, handler, filter, guard, strategy, pure function | unit: `*.spec.ts` next to the file, dependencies replaced with `jest.fn()`                                 |
| controller, DTO, pipe, app setup                         | e2e: `apps/api/test/<module>.e2e-spec.ts`, supertest with `createTestApp` / `resetDb` from `test/utils.ts` |

A change in API behavior also needs an e2e test.

### Web (`apps/web`)

If `apps/web/package.json` has no `test` script, ask before installing anything. After a yes, resolve `next` from the `web` workspace and read its `dist/docs/app/guides/testing/vitest.md` (the package may be hoisted to the repo root or nested in `apps/web/node_modules`), install Vitest and Testing Library in the `web` workspace, resolve the `@/*` alias, add the `test` script, and add the command to `apps/web/CLAUDE.md` in place of "There are no web tests yet." On a no, stop.

Tests are `*.test.ts(x)` next to the file. Query by role and label, as a user would. Mock the network at `@/shared/api`; wrap query code in a fresh `QueryClientProvider` with retries off; give translated components the real messages through `NextIntlClientProvider`. Vitest cannot render async Server Components: say so instead of forcing it.

## 4. Run

- Unit: `npm test -w apps/api -- <file>`
- E2E: `npm run db:up`, then `npm run test:e2e -w apps/api -- <file>`
- Web: `npm test -w apps/web -- <file>`
- Web also: `npm run lint` and `npm run build -w apps/web`.

A failing test is either a wrong test (fix it) or a bug in the code. For a bug: keep the test failing, do not weaken the assertion or skip it, and report it. For each test that passed on the first run, check it can fail: it must assert something that would differ if the behavior broke.

## 5. Report

Test files written, cases covered, the command and its real result, bugs found (expected vs actual, `file:line`), and what was left untested and why. If something could not run (no Postgres, no Docker), say so. Do not commit.
