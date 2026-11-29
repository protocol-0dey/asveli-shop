#!/usr/bin/env bash
# ASVELI message bus: Claude <-> Argon <-> owner. Messages are small Markdown files in bus/ on branch main,
# carried by git. Works the same on the server (Argon) and in Claude's workspace.
#
#   ops/bus.sh send <to> <type> <slug> [reply-to-id] < body.md
#        to:   argon | claude | owner
#        type: task | question | answer | report | review | note
#   ops/bus.sh inbox [me]        new messages for me (default: $BUS_ME)
#   ops/bus.sh show <id>         print one message (inbox or archive)
#   ops/bus.sh done <id> [note]  mark a message handled (moves it to bus/archive/)
#   ops/bus.sh log [n]           last n messages of the whole conversation (default 15)
#
# Who am I: $BUS_ME, else "argon" for user admin on the server, else "claude".
# All writes go through a private worktree on origin/main, so your own branch (argon/*, claude/*) is never touched.
# Never put keys, passwords, tokens or customer data in a message.
set -euo pipefail

ROOT="$(git -C "$(dirname "$0")/.." rev-parse --show-toplevel)"
WT="$(git -C "$ROOT" rev-parse --git-common-dir)"; case "$WT" in /*) ;; *) WT="$ROOT/$WT";; esac; WT="$WT/bus-worktree"
ME="${BUS_ME:-$([ "${USER:-}" = admin ] && echo argon || echo claude)}"
die() { echo "bus: $*" >&2; exit 1; }

prep() {                                   # fresh detached checkout of origin/main in the private worktree
  git -C "$ROOT" fetch -q origin "+refs/heads/main:refs/remotes/origin/main"
  if [ ! -e "$WT/.git" ]; then git -C "$ROOT" worktree prune; git -C "$ROOT" worktree add -q --detach "$WT" origin/main; fi
  git -C "$WT" checkout -q --detach origin/main
  git -C "$WT" reset -q --hard origin/main
}
push() {                                   # commit in the worktree and push to main; one retry on a race
  git -C "$WT" -c user.name="${BUS_NAME:-$ME}" -c user.email="${BUS_EMAIL:-$ME@asveli.local}" commit -q -m "$1" -m "${2:-}"
  for i in 1 2 3; do
    if git -C "$WT" -c push.negotiate=true push -q origin HEAD:main 2>/dev/null; then return 0; fi
    git -C "$WT" fetch -q origin "+refs/heads/main:refs/remotes/origin/main" && git -C "$WT" rebase -q origin/main || die "rebase failed, try again"
  done
  die "push failed"
}
find_msg() { for d in inbox/argon inbox/claude inbox/owner archive; do [ -f "$WT/bus/$d/$1.md" ] && { echo "bus/$d/$1.md"; return; }; done; die "no message $1"; }

cmd="${1:-}"; shift || true
case "$cmd" in
  send)
    to="${1:-}"; type="${2:-}"; slug="${3:-}"; ref="${4:-}"
    [[ "$to" =~ ^(argon|claude|owner)$ ]] || die "to must be argon|claude|owner"
    [[ "$type" =~ ^(task|question|answer|report|review|note)$ ]] || die "type must be task|question|answer|report|review|note"
    [[ "$slug" =~ ^[a-z0-9-]{3,40}$ ]] || die "slug: 3-40 chars a-z 0-9 -"
    body="$(cat)"; [ -n "$body" ] || die "empty body (pass it on stdin)"
    if grep -qE 'asv_[A-Za-z0-9_-]{16,}|shpat_[a-f0-9]{16,}|ya29\.|refresh_token|-----BEGIN [A-Z ]*PRIVATE KEY' <<<"$body"; then die "the message looks like it contains a secret; remove it"; fi
    prep
    id="$(date -u +%Y%m%d-%H%M%S)-$ME-$slug"
    mkdir -p "$WT/bus/inbox/$to"
    { printf -- '---\nid: %s\nfrom: %s\nto: %s\ntype: %s\nreply_to: %s\ndate: %s\n---\n\n' "$id" "$ME" "$to" "$type" "${ref:-}" "$(date -u +%FT%TZ)"
      printf '%s\n' "$body"; } > "$WT/bus/inbox/$to/$id.md"
    git -C "$WT" add "bus/inbox/$to/$id.md"
    push "bus: $ME -> $to: $type $slug" "${BUS_TRAILER:-}"
    echo "$id" ;;
  inbox)
    who="${1:-$ME}"; prep
    shopt -s nullglob; files=("$WT/bus/inbox/$who/"*.md)
    [ ${#files[@]} -eq 0 ] && { echo "(no new messages for $who)"; exit 0; }
    for f in "${files[@]}"; do
      printf '%s  %s  %s\n' "$(basename "$f" .md)" "$(sed -n 's/^type: //p' "$f" | head -1)" "$(grep -m1 -vE '^(---|[a-z_]+:.*|)$' "$f" | cut -c1-90)"
    done ;;
  show)
    [ -n "${1:-}" ] || die "id?"; prep; cat "$WT/$(find_msg "$1")" ;;
  done)
    [ -n "${1:-}" ] || die "id?"; prep; src="$(find_msg "$1")"
    [[ "$src" == bus/archive/* ]] && { echo "already done"; exit 0; }
    mkdir -p "$WT/bus/archive"; git -C "$WT" mv "$src" "bus/archive/$1.md"
    printf '\n---\nhandled by %s at %s%s\n' "$ME" "$(date -u +%FT%TZ)" "${2:+: $2}" >> "$WT/bus/archive/$1.md"
    git -C "$WT" add "bus/archive/$1.md"
    push "bus: $ME handled $1" "${BUS_TRAILER:-}"; echo "done $1" ;;
  log)
    prep; n="${1:-15}"
    ( cd "$WT/bus" 2>/dev/null && ls inbox/*/*.md archive/*.md 2>/dev/null || true ) | awk -F/ '{print $NF" "$0}' | sort | tail -n "$n" | \
      while read -r name path; do printf '%s  [%s]\n' "${name%.md}" "$(dirname "$path")"; done ;;
  *) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
