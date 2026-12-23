#!/usr/bin/env bash
# Captures fresh v3 FotMob-style screenshots from the running Vite dev server using headless Chrome.
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:5173}"
OUT_DIR="$(cd "$(dirname "$0")/.." && pwd)/docs/screenshots"
mkdir -p "$OUT_DIR"

shoot() {
  local name="$1" route="$2" height="${3:-1000}"
  local profile
  profile="$(mktemp -d)"
  google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars \
    --user-data-dir="$profile" --window-size=1440,"$height" \
    --virtual-time-budget=20000 --run-all-compositor-stages-before-draw \
    --screenshot="$OUT_DIR/$name.png" "$BASE_URL/#$route" >/dev/null 2>&1
  rm -rf "$profile"
  echo "captured $name.png ($route)"
}

shoot v3-home-dark "/" 1000
shoot v3-mls-conferences "/league/usa.1" 1300
shoot v3-inter-miami-squad "/team/usa.1/20232" 1300
shoot v3-match-detail "/match/eng.1/${MATCH_ID:-401879202}" 1000
