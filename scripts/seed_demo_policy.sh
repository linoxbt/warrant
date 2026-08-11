#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "=== Seeding certified policies ==="
npx tsx "$ROOT_DIR/scripts/seed_demo_policy.ts"

echo
echo "=== Generating demo record fixtures ==="
npx tsx "$ROOT_DIR/scripts/generate_demo_records.ts"
