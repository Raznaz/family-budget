#!/usr/bin/env bash
# Stop / SubagentStop: alerts when sensitive files changed since the previous run.
# It only reports; it cannot undo or block anything.
# Compares checksums, not git status, so ignored files such as .env are covered.
# The first run only records the baseline.

source "$(dirname "$0")/lib.sh"
init_state
cd "$PROJECT_DIR" || exit 0

snapshot() {
  {
    # Secrets and agent instructions, at any depth.
    find . \( -name node_modules -o -name .git -o -name .next -o -name dist -o -path ./.claude \) -prune -o \
      -type f \( -name '.env*' -o -name CLAUDE.md -o -name AGENTS.md \) -print
    # Agent config and skills, enforcement, CI and database schema history.
    find .claude .agents .mcp.json .husky/pre-commit .github/workflows apps/api/prisma/migrations \
      docker-compose.yml -path .claude/worktrees -prune -o -type f ! -name .DS_Store -print 2>/dev/null
  } | LC_ALL=C sort | while IFS= read -r file; do
    printf '%s\t%s\n' "$(cksum <"$file")" "${file#./}"
  done
}

state="$STATE_DIR/protected-paths"
current=$(snapshot)

if [[ -f $state ]]; then
  # Lines present on one side only are added, removed or modified files.
  changed=$(LC_ALL=C comm -3 <(LC_ALL=C sort "$state") <(LC_ALL=C sort <<<"$current") |
    awk -F'\t' 'NF { print $NF }' | LC_ALL=C sort -u | paste -sd ' ' -)
  [[ -n $changed ]] && alert "Изменены защищённые файлы: $changed"
fi

printf '%s\n' "$current" >"$state"
exit 0
