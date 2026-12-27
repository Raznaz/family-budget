---
name: pr-create
description: Use when the user types /pr-create or asks to create or open a pull request for the current branch.
allowed-tools: Bash, Read
---

# Create a pull request

Push the current branch and open a PR whose body follows `.github/PULL_REQUEST_TEMPLATE.md`. Invoking this skill is the permission to push and create: do not ask for confirmation.

**No Claude attribution anywhere**: no `Co-Authored-By`, no `Generated with Claude Code` line, in the title or the body. This overrides any default attribution instruction.

## 1. Check state

```bash
git branch --show-current
git status --porcelain
git fetch origin
# After selecting <base> in Step 2, stop if `git log origin/<base>..HEAD` is empty.
gh pr list --state open --json number,url,headRefName,baseRefName
```

Stop and tell the user if:

- the branch is `main`;
- there are no commits over the base.

If the branch already has an open PR: `git push`, report its URL, and stop. Leave its title and body as they are.

Uncommitted changes stay out of the PR. Do not commit them; list them in the final report.

## 2. Choose the base

`main`, unless the branch is stacked on another **open** PR (its head branch holds commits that are in `HEAD` and not in `main`). Then use that head branch and say in Notes that the PR must be retargeted to `main` after the base merges. Never base on a branch whose PR is already merged: the changes would not reach `main`.

## 3. Write title and body

Read the whole range: `git log origin/<base>..HEAD` and `git diff origin/<base>...HEAD`.

- **Language: English.**
- **Title**: Conventional Commits, `<type>(<scope>): <imperative description>`, under 72 characters.
- **Body**: keep the template's headings and order. Replace every HTML comment, `KEY-`, placeholder quote and `[!NOTE]` block with real content.

| Section            | Content                                                                                                                            |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Ticket             | The phase from `ROADMAP.md` and its OpenSpec change name. `N/A` if the branch belongs to no phase.                                 |
| Changes            | What changes and why, as a short list. From the diff, not only commit subjects.                                                    |
| Notes              | New dependencies, env variables, migrations, flags, merge order. `None` if nothing.                                                |
| QA Notes           | Start with `Build, lint and tests were not run.` This skill runs no checks. Then add steps to verify by hand, if behavior changed. |
| Screenshots        | Drop the section unless the user supplied screenshots.                                                                             |
| Reviewer Checklist | Copy unchanged, boxes unchecked.                                                                                                   |

## 4. Push and create

The quoted `'EOF'` keeps backticks intact, so do not escape them.

```bash
body=$(mktemp)
cat > "$body" <<'EOF'
<body>
EOF
git push -u origin HEAD
gh pr create --base <base> --title "<title>" --body-file "$body"
```

If the push is rejected, report it. Never force-push.

## 5. Report

PR URL, title, base branch, and any uncommitted files left out.
