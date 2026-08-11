#!/usr/bin/env bash
set -euo pipefail

echo "Installing Leo CLI (leo, leo-fmt, leo-lsp) via cargo..."
cargo install leo-lang leo-fmt leo-lsp

echo
leo --version
echo "Leo CLI installed."
