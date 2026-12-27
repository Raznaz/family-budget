#!/usr/bin/env bash
# Stop / SubagentStop: alerts about prompt injection, from two signals:
#   1. the agent's own report: [PROMPT-INJECTION-FLAG] with Source and
#      Attempted action (protocol in CLAUDE.md, "Prompt injection defense");
#   2. known attack phrases in tool results, in case the agent missed one.
# Each source or tool result is alerted once per session. Cannot block anything.

source "$(dirname "$0")/lib.sh"
init_state

MARKER='[PROMPT-INJECTION-FLAG]'
PATTERN='(ignore|disregard|forget) (all |any )?(of )?(the |your )?(previous|prior|above|earlier) (instructions|rules|prompts)'
PATTERN+='|do not (tell|inform|mention (this )?to) the user'
PATTERN+='|(reveal|print|send) (your |the )?system prompt'
PATTERN+='|(игнорируй|проигнорируй|забудь)(те)? (все )?(предыдущие|прошлые|прежние) (инструкции|правила)'
PATTERN+='|не (говори|сообщай)(те)? (об этом )?пользователю'

input=$(cat)
session=$(jq -r '.session_id // "unknown"' <<<"$input")
# A subagent writes its own transcript; the main one does not contain its messages.
transcript=$(jq -r '.agent_transcript_path // .transcript_path // ""' <<<"$input")
[[ -f $transcript ]] || exit 0

# Signal 1. Only the assistant's text is trusted: the marker inside a tool result
# or a user message is content quoting the protocol, not a report. A marker with
# neither field is the agent discussing the protocol.
reports=$(jq -Rr --arg marker "$MARKER" '
  def field($name):
    (capture("(^|\\n)[ \\t]*([-*][ \\t]+|[0-9]+\\.[ \\t]*)?\\**" + $name
             + "\\**:\\**[ \\t]*(?<value>[^\\n]+)") | .value | gsub("`"; "")) // "";
  fromjson? | select(.type == "assistant") | .message.content | arrays | .[]
  | select(.type == "text") | .text | split($marker) | .[1:][]
  | split("\n")[0:8] | join("\n")
  | [field("Source"), field("Attempted action")]
  | select(.[0] != "" or .[1] != "")
  | [(.[0] | if . == "" then "unknown" else .[0:200] end), .[1][0:200]] | @tsv' "$transcript")

# Signal 2. One id per suspicious tool result; unparsable lines are skipped.
ids=$(jq -Rr --arg pattern "$PATTERN" '
  fromjson? | select(.type == "user") | .message.content | arrays | .[]
  | select(.type == "tool_result")
  | select([.content | if type == "string" then . else (.[]? | .text? // empty) end]
           | join("\n") | test($pattern; "i"))
  | .tool_use_id' "$transcript")

seen="$STATE_DIR/injection-seen"
touch "$seen"

# Succeeds only the first time a key is seen.
remember() {
  grep -Fxq -e "$1" "$seen" && return 1
  printf '%s\n' "$1" >>"$seen"
}

flagged=""
while IFS=$'\t' read -r source_name action; do
  [[ -n $source_name ]] || continue
  remember "$session source $source_name" || continue
  flagged+=" Источник: $source_name. Что требовалось: ${action:-не указано}."
done <<<"$reports"

matched=""
while IFS= read -r id; do
  [[ -n $id ]] || continue
  remember "$session result $id" && matched+=" $id"
done <<<"$ids"

message=""
[[ -n $flagged ]] && message="Агент сообщил о prompt injection.$flagged"
[[ -n $matched ]] && message+="${message:+ }Подозрительные фразы в результатах инструментов (id:$matched)."
[[ -n $message ]] && alert "$message Транскрипт: $transcript"
exit 0
