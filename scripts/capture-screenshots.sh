#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
mkdir -p docs/screenshots /tmp/iron-coach-shot-desktop /tmp/iron-coach-shot-mobile
python3 -m http.server 8766 --bind 127.0.0.1 >/tmp/iron-coach-screenshot-server.log 2>&1 &
SERVER_PID=$!
trap 'kill "$SERVER_PID" 2>/dev/null || true' EXIT
sleep 1
firefox --headless -no-remote -profile /tmp/iron-coach-shot-desktop --window-size=1440,1100 --screenshot="$ROOT/docs/screenshots/dashboard-desktop.png" http://127.0.0.1:8766/
firefox --headless -no-remote -profile /tmp/iron-coach-shot-mobile --window-size=430,932 --screenshot="$ROOT/docs/screenshots/dashboard-mobile.png" http://127.0.0.1:8766/
