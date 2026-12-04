#!/bin/bash
set -uo pipefail
exec </dev/null

ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)
MODE=${1:-check}
REF=${2:-upstream/main}
BRANCH=${BRANCH:-main}
PY=${PYTHON:-python3}
case "$PY" in */*) PY=$(cd "$(dirname "$PY")" && pwd)/$(basename "$PY") || exit 1 ;; esac
WORK=$(mktemp -d)
TREE=${TREE_DIR:-$WORK/tree}
LOGS=${LOG_DIR:-$WORK/logs}
mkdir -p "$LOGS"
export NODE_OPTIONS=${NODE_OPTIONS:---max-old-space-size=16384}
export HUSKY=0

say() { echo "$*"; }
cleanup() { [ -n "${KEEP:-}" ] || git -C "$ROOT" worktree remove --force "$TREE" > /dev/null 2>&1; }
step() {
  local name=$1; shift
  if "$@" > "$LOGS/$name.log" 2>&1; then say "pass  $name"; return 0; fi
  say "FAIL  $name"
  tail -40 "$LOGS/$name.log" | sed 's/^/      /'
  cleanup
  exit 1
}

case "$MODE" in check|commit) ;; *) echo "usage: sync.sh check|commit [upstream ref]"; exit 2 ;; esac
[ -n "${BACKEND_DIR:-}" ] || { echo "set BACKEND_DIR to a ComfyUI checkout"; exit 2; }
BACKEND_DIR=$(cd "$BACKEND_DIR" && pwd) || exit 1

git -C "$ROOT" remote get-url upstream > /dev/null 2>&1 \
  || git -C "$ROOT" remote add upstream https://github.com/Comfy-Org/ComfyUI_frontend.git
git -C "$ROOT" fetch -q upstream --tags || { say "cannot fetch ComfyUI_frontend"; exit 1; }
TARGET=$(git -C "$ROOT" rev-parse "$REF^{commit}") || exit 1
say "upstream  ${TARGET:0:9}  $(git -C "$ROOT" log --format=%s -1 "$TARGET" | cut -c1-70)"

git -C "$ROOT" worktree add -q --detach "$TREE" "$TARGET" || exit 1
rsync -a --exclude node_modules "$ROOT/opennodes/" "$TREE/opennodes/"
rm -f "$TREE"/opennodes/strip/pieces/*.patch
echo "$TARGET" > "$TREE/opennodes/strip/upstream.txt"

step upstream-install bash -c "cd '$TREE' && pnpm install --frozen-lockfile"
step stand-ins bash -c "cd '$TREE' && node opennodes/strip/stubgen.mjs ."
step api-nodes env BACKEND_DIR="$BACKEND_DIR" FRONTEND_DIR="$TREE" "$PY" -I "$TREE/opennodes/strip/api_nodes.py"
step strip-without-pieces bash -c "cd '$TREE' && OPENNODES_SKIP_PIECES=1 node opennodes/strip/apply.mjs"
step pieces bash -c "cd '$TREE' && FRONTEND_DIR='$TREE' '$PY' -I opennodes/strip/brand_piece.py && FRONTEND_DIR='$TREE' '$PY' -I opennodes/strip/pieces.py"
step strip bash -c "cd '$TREE' && node opennodes/strip/apply.mjs"
step install bash -c "cd '$TREE' && pnpm install --no-frozen-lockfile"
step typecheck bash -c "cd '$TREE' && pnpm typecheck"
step build bash -c "cd '$TREE' && pnpm build:dist"
step check bash -c "cd '$TREE' && node opennodes/strip/check.mjs"
step unit-tests bash -c "cd '$TREE' && UNIT_RESULT_DIR='$LOGS' node opennodes/strip/unit.mjs"

if [ "$MODE" = check ]; then
  say "all checks passed on ComfyUI_frontend ${TARGET:0:9}"
  cleanup
  exit 0
fi

git -C "$TREE" add -A
NEW_TREE=$(git -C "$TREE" write-tree)
BASE=$(git -C "$ROOT" rev-parse --verify -q "refs/heads/$BRANCH^{commit}" || true)
if [ -z "${FRESH:-}" ] && [ -n "$BASE" ] && git -C "$ROOT" cat-file -e "$BASE:opennodes/strip/manifest.json" 2> /dev/null; then
  if [ "$(git -C "$ROOT" rev-parse "$BASE^{tree}")" = "$NEW_TREE" ]; then
    say "$BRANCH already holds this tree"
    cleanup
    exit 0
  fi
  PARENTS=(-p "$BASE")
else
  PARENTS=()
fi
COMMIT=$(git -C "$ROOT" commit-tree "$NEW_TREE" "${PARENTS[@]}" -m "Sync with ComfyUI_frontend ${TARGET:0:9}" -m "$(git -C "$ROOT" log --format=%s -1 "$TARGET")")
git -C "$ROOT" update-ref "refs/heads/$BRANCH" "$COMMIT"
cleanup
say "committed ${COMMIT:0:9} on $BRANCH"
echo "$COMMIT" > "$LOGS/commit.txt"
