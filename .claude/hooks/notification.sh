#!/usr/bin/env bash
# Notification: Claude Code is waiting for the user.

osascript -e 'display notification "Claude ждёт ввода" with title "Claude Code" sound name "Glass"' >/dev/null 2>&1
exit 0
