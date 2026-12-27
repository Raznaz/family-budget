#!/usr/bin/env bash
# Notification: Claude Code is waiting for the user (finished and idle, or needs a
# permission). Shows a macOS notification with a sound. Cannot block anything.

command -v osascript >/dev/null 2>&1 || exit 0
message=$(jq -r '.message // empty' 2>/dev/null)

osascript -e 'on run argv' \
  -e 'display notification (item 1 of argv) with title "Claude Code" subtitle (item 2 of argv) sound name "Glass"' \
  -e 'end run' "${message:-Claude ждёт ввода}" "$(basename "${CLAUDE_PROJECT_DIR:-$PWD}")" >/dev/null 2>&1
exit 0
