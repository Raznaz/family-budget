#!/usr/bin/env bash
# UserPromptSubmit: blocks a prompt that contains a secret, before it reaches the model.
# Exit 0 lets the prompt through; exit 2 blocks it and shows stderr to the user.
# The secret itself is never printed.

block() {
  echo "prompt-guard: $1" >&2
  # Best-effort log of the reason only, never of the prompt.
  if git_dir=$(git -C "${CLAUDE_PROJECT_DIR:-$PWD}" rev-parse --absolute-git-dir 2>/dev/null); then
    mkdir -p "$git_dir/claude-hooks" &&
      printf '%s prompt-guard: %s\n' "$(date '+%F %T')" "$1" >>"$git_dir/claude-hooks/alerts.log"
  fi
  exit 2
}

command -v jq >/dev/null 2>&1 || block "jq не найден, проверить сообщение нечем. Установите: brew install jq"
prompt=$(jq -er '.prompt // ""') || block "не удалось разобрать входные данные хука"

found() { # $1 - label
  block "в сообщении похоже есть $1. Уберите значение и отправьте снова; настоящий секрет лучше перевыпустить."
}

check() { # $1 - label, $2 - extended regex
  if grep -Eq -e "$2" <<<"$prompt"; then
    found "$1"
  fi
}

check "приватный ключ"             '-----BEGIN [A-Z ]*PRIVATE KEY-----'
check "API-ключ (sk-...)"          '(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{20,}'
check "токен GitHub"               '(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})'
check "ключ AWS"                   'AKIA[0-9A-Z]{16}'
check "ключ Google API"            'AIza[0-9A-Za-z_-]{35}'
check "токен Slack"                'xox[baprs]-[A-Za-z0-9-]{10,}'
check "JWT"                        'eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}'

check "ключ Stripe"                '(sk|rk)_(live|test)_[0-9A-Za-z]{24,}'
check "webhook Slack"              'https://hooks\.slack\.com/services/[A-Za-z0-9/_-]{20,}'
check "токен npm"                  '(npm_[A-Za-z0-9]{36}|_authToken[[:space:]]*=[[:space:]]*[A-Za-z0-9._~+/-]{16,})'

# name=value or "name": "value". The value must contain a digit, so that code
# such as access_token = getTokenFromCookie does not block the prompt.
names='(api[_-]?key|api[_-]?token|access[_-]?token|auth[_-]?token|secret[_-]?key|client[_-]?secret|jwt[_-]?secret|password)'
assignment="$names[\"']?[[:space:]]*[=:][[:space:]]*[\"']?[A-Za-z0-9_~+/-]{16,}"
if grep -Eio -e "$assignment" <<<"$prompt" | sed -E 's/^[^=:]*[=:]//' | grep -q '[0-9]'; then
  found "значение секретной переменной (ключ, токен или пароль)"
fi

# Database URLs with a password; local dev databases are allowed.
if grep -Eo '(postgres(ql)?|mysql|mongodb(\+srv)?|redis)://[^[:space:]/:@]*:[^[:space:]/@]+@[^[:space:]/:?]+' <<<"$prompt" |
  grep -Evq '@(localhost|127\.0\.0\.1)$'; then
  block "в сообщении есть строка подключения к БД с паролем. Замените пароль на <password>."
fi

exit 0
