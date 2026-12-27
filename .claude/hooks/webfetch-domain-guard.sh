#!/usr/bin/env bash
# PreToolUse (WebFetch): domains outside the allowlist need the user's confirmation.
# Allowed domain: exit 0 with no output, so the normal permission rules apply.
# Anything else: permissionDecision "ask". If the check cannot run: exit 2 (block).

# A domain also covers its subdomains.
# Keep in sync with the WebFetch(domain:...) allows in .claude/settings.json
# (two rules per domain: itself and *.domain).
ALLOWED_DOMAINS=(
  nextjs.org
  react.dev
  nestjs.com
  prisma.io
  typescriptlang.org
  nodejs.org
  developer.mozilla.org
  tailwindcss.com
  vitest.dev
  jestjs.io
  testing-library.com
  postgresql.org
  docs.npmjs.com
  code.claude.com
  docs.claude.com
  docs.github.com
  w3.org
)

ask() {
  jq -n --arg reason "webfetch-domain-guard: $1" '{
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "ask",
      permissionDecisionReason: $reason
    }
  }' || { echo "webfetch-domain-guard: не удалось сформировать запрос подтверждения" >&2; exit 2; }
  exit 0
}

command -v jq >/dev/null 2>&1 || { echo "webfetch-domain-guard: jq не найден (brew install jq)" >&2; exit 2; }
url=$(jq -er '.tool_input.url') || { echo "webfetch-domain-guard: во входных данных нет URL" >&2; exit 2; }

# Only a plain http(s)://host[:port] form is trusted; userinfo, backslashes and
# non-ASCII hosts fail the match, so they cannot disguise the real host.
pattern='^[Hh][Tt][Tt][Pp][Ss]?://([A-Za-z0-9.-]+)(:[0-9]+)?([/?#]|$)'
[[ $url =~ $pattern ]] || ask "нестандартный URL, проверьте его перед запросом"

host=$(tr '[:upper:]' '[:lower:]' <<<"${BASH_REMATCH[1]}")
host=${host%.}

for domain in "${ALLOWED_DOMAINS[@]}"; do
  [[ $host == "$domain" || $host == *".$domain" ]] && exit 0
done

ask "домен $host не в списке разрешённых. Проверьте весь URL: в параметрах могут уходить данные. Чтобы не спрашивать впредь, добавьте домен в ALLOWED_DOMAINS в .claude/hooks/webfetch-domain-guard.sh и в разрешения WebFetch(domain:...) в .claude/settings.json."
