#!/usr/bin/env bash
# ASVELI — snapshot of the live Shopify theme into git (branch `theme-snapshots`, folder theme/).
# Every run pulls all theme files with Shopify CLI and commits only if something changed, so the branch history
# is a full, restorable copy of the theme at every point in time. Nothing on Shopify is changed (pull only).
#
# One-time setup (on the server, as the user that owns the repo clone):
#   1. Shopify admin → Apps → install "Theme Access" (by Shopify) → create a password for yourself; it arrives by e-mail.
#   2. printf 'SHOPIFY_CLI_THEME_TOKEN=%s\n' 'shptka_...' > ~/.asveli-theme.env && chmod 600 ~/.asveli-theme.env
#      (type the password yourself; never paste it into chats or commit it)
#   3. ops/theme-snapshot.sh            # first run, check the output
#   4. ops/theme-snapshot.sh install    # hourly systemd user timer
# Restore an old version: git checkout <commit> -- theme/ in the snapshots worktree, then `shopify theme push --unpublished`.
set -euo pipefail

STORE="${ASVELI_SHOPIFY_STORE:-7swy-tm9r7v-6z.myshopify.com}"
THEME_ID="${ASVELI_THEME_ID:-205847986440}"
BRANCH="${ASVELI_SNAPSHOT_BRANCH:-theme-snapshots}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"
WT="$REPO/.git/theme-snapshot-worktree"
ENV_FILE="${ASVELI_THEME_ENV:-$HOME/.asveli-theme.env}"
CLI_VER="3"

if [ "${1:-}" = "install" ]; then
  mkdir -p "$HOME/.config/systemd/user"
  cat > "$HOME/.config/systemd/user/asveli-theme-snapshot.service" <<EOF
[Unit]
Description=ASVELI Shopify theme snapshot to git
[Service]
Type=oneshot
ExecStart=$REPO/ops/theme-snapshot.sh
EOF
  cat > "$HOME/.config/systemd/user/asveli-theme-snapshot.timer" <<EOF
[Unit]
Description=Hourly ASVELI theme snapshot
[Timer]
OnCalendar=hourly
RandomizedDelaySec=300
Persistent=true
[Install]
WantedBy=timers.target
EOF
  systemctl --user daemon-reload
  systemctl --user enable --now asveli-theme-snapshot.timer
  loginctl enable-linger "$USER" 2>/dev/null || sudo loginctl enable-linger "$USER" || true
  systemctl --user list-timers asveli-theme-snapshot.timer --no-pager
  exit 0
fi

[ -f "$ENV_FILE" ] || { echo "Missing $ENV_FILE (Theme Access password). See the header of this script." >&2; exit 1; }
[ "$(stat -c %a "$ENV_FILE")" = "600" ] || { echo "$ENV_FILE must be chmod 600" >&2; exit 1; }
set -a; . "$ENV_FILE"; set +a
[ -n "${SHOPIFY_CLI_THEME_TOKEN:-}" ] || { echo "SHOPIFY_CLI_THEME_TOKEN is empty in $ENV_FILE" >&2; exit 1; }
export SHOPIFY_FLAG_STORE="$STORE" SHOPIFY_CLI_NO_ANALYTICS=1

cd "$REPO"
git config remote.origin.fetch "+refs/heads/main:refs/remotes/origin/main"
if git ls-remote --exit-code --heads origin "$BRANCH" >/dev/null 2>&1; then
  git fetch -q origin "+refs/heads/$BRANCH:refs/remotes/origin/$BRANCH"
  HAVE_REMOTE=1
else
  HAVE_REMOTE=0
fi
if [ ! -d "$WT" ]; then
  if [ "$HAVE_REMOTE" = 1 ]; then git worktree add -q -B "$BRANCH" "$WT" "origin/$BRANCH"
  else
    git worktree add -q --detach "$WT"
    git -C "$WT" checkout -q --orphan "$BRANCH"
    git -C "$WT" rm -rq --cached . >/dev/null 2>&1 || true
    find "$WT" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
  fi
elif [ "$HAVE_REMOTE" = 1 ]; then
  git -C "$WT" reset -q --hard "origin/$BRANCH"
fi

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT; mkdir -p "$TMP/theme"
npx -y "@shopify/cli@$CLI_VER" theme pull --theme "$THEME_ID" --path "$TMP/theme" --force >"$TMP/pull.log" 2>&1 || { tail -20 "$TMP/pull.log" >&2; exit 1; }
[ -f "$TMP/theme/layout/theme.liquid" ] || { echo "Pull returned no layout/theme.liquid; not touching the snapshot." >&2; exit 1; }

rm -rf "$WT/theme"; cp -a "$TMP/theme" "$WT/theme"
printf '# Snapshots of the live Shopify theme %s (store %s)\nWritten by ops/theme-snapshot.sh on main. Do not edit by hand.\n' "$THEME_ID" "$STORE" > "$WT/README.md"
cd "$WT"
git add -A
if git diff --cached --quiet; then echo "theme unchanged"; exit 0; fi
git -c user.name="ASVELI snapshot" -c user.email="noreply@asveli.com" commit -q -m "theme snapshot $(date -u +%Y-%m-%dT%H:%MZ)

$(git diff --cached --stat HEAD 2>/dev/null | tail -1)"
git push -q origin "HEAD:refs/heads/$BRANCH"
echo "snapshot pushed: $(git rev-parse --short HEAD) $(git show --stat --format= HEAD | tail -1)"
