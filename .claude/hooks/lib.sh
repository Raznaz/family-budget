# Shared by the alert hooks; sourced, not executed.

# Sets PROJECT_DIR and STATE_DIR (inside .git, so it is never committed).
init_state() {
  PROJECT_DIR=${CLAUDE_PROJECT_DIR:-$PWD}
  local git_dir
  git_dir=$(git -C "$PROJECT_DIR" rev-parse --absolute-git-dir 2>/dev/null) || exit 0
  STATE_DIR="$git_dir/claude-hooks"
  mkdir -p "$STATE_DIR"
}

# $1 - alert text. Writes a log line, shows a macOS notification and a message in Claude Code.
alert() {
  printf '%s %s\n' "$(date '+%F %T')" "$1" >>"$STATE_DIR/alerts.log"
  if command -v osascript >/dev/null 2>&1; then
    osascript -e 'on run argv' -e 'display notification (item 1 of argv) with title "Claude Code"' \
      -e 'end run' "$1" >/dev/null 2>&1
  fi
  jq -n --arg message "$1" '{systemMessage: $message}'
}
