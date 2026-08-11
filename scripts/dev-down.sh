#!/usr/bin/env bash
set -euo pipefail

echo "Stopping warrant dev processes (prover-service, decision-console, auditor-portal)..."
pkill -f "apps/prover-service" 2>/dev/null || true
pkill -f "apps/decision-console" 2>/dev/null || true
pkill -f "apps/auditor-portal" 2>/dev/null || true
echo "Done."
