#!/usr/bin/env bash
set -euo pipefail

echo "Stopping warrant dev processes (prover-service, console)..."
pkill -f "apps/prover-service" 2>/dev/null || true
pkill -f "apps/console" 2>/dev/null || true
echo "Done."
