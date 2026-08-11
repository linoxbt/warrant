#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONTRACTS_DIR="$ROOT_DIR/contracts"

for program_dir in "$CONTRACTS_DIR"/*/; do
  program_name="$(basename "$program_dir")"
  if [ -f "$program_dir/program.json" ]; then
    echo "=== Building $program_name ==="
    (cd "$program_dir" && leo build)
  fi
done

echo "All contracts built."
