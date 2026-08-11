#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PID_DIR="$ROOT_DIR/.dev-pids"
mkdir -p "$PID_DIR"

start() {
  local name="$1"
  local dir="$2"
  echo "Starting $name..."
  (cd "$dir" && pnpm dev > "$ROOT_DIR/.dev-pids/$name.log" 2>&1 &)
  sleep 1
}

start "prover-service" "$ROOT_DIR/apps/prover-service"
start "decision-console" "$ROOT_DIR/apps/decision-console"
start "auditor-portal" "$ROOT_DIR/apps/auditor-portal"

echo
echo "Warrant stack starting:"
echo "  prover-service    -> http://localhost:4101"
echo "  decision-console  -> http://localhost:4200"
echo "  auditor-portal    -> http://localhost:4300"
echo
echo "Logs: $PID_DIR/*.log"
echo "Stop with: pnpm stack:down"
