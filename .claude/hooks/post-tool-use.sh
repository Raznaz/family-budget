#!/usr/bin/env bash
# PostToolUse (Edit|Write): formats the changed file with Prettier.
# Exit code 2 shows stderr to Claude, e.g. a syntax error in the file.

file=$(jq -r '.tool_input.file_path // empty')
project=${CLAUDE_PROJECT_DIR:-$PWD}
prettier="$project/node_modules/.bin/prettier"

# Skip files outside the project and checkouts without installed dependencies.
[[ $file == "$project"/* && -f $file && -x $prettier ]] || exit 0

# Run from the root so that .prettierignore applies.
cd "$project" && "$prettier" --write --ignore-unknown --log-level warn "$file" >&2 || exit 2
