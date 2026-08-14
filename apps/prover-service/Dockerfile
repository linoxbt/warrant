# syntax=docker/dockerfile:1
#
# Build context is the REPO ROOT, not this directory — prover-service needs
# sibling paths (contracts/, packages/sdk, packages/shared) copied in at the
# relative depths packages/sdk/src/contractsPath.ts expects. Railway's
# service root directory must be "." with dockerfilePath set to this file's
# path (see railway.json at the repo root).

# ---- Stage 1: compile the leo CLI -----------------------------------------
# Pinned to 4.4.1 — the exact version every circuit in this repo was written
# and tested against (see docs/leo-syntax-notes.md). An unpinned
# `cargo install leo-lang` could pull a newer, syntax-incompatible release.
FROM rust:1-bookworm AS leo-builder

RUN apt-get update && apt-get install -y --no-install-recommends \
    pkg-config libssl-dev clang libclang-dev cmake build-essential \
    && rm -rf /var/lib/apt/lists/*

# Only leo-lang itself — leo-fmt/leo-lsp are dev tools, not needed to run
# `leo execute`/`leo run`, and skipping them saves real build time.
RUN cargo install leo-lang@4.4.1

# ---- Stage 2: runtime -------------------------------------------------------
# Must be glibc-based (not Alpine/musl) — the compiled leo binary dynamically
# links libssl.so.3/libcrypto.so.3/libstdc++.so.6 (confirmed via `ldd`).
# node:*-bookworm-slim doesn't ship libssl3 by default (Node's own build
# doesn't need it), so `leo` fails at runtime with "libssl.so.3: cannot open
# shared object file" unless it's installed explicitly. ca-certificates is
# needed too — leo execute makes outbound HTTPS calls to a live Aleo endpoint.
# Node 22+ is required, not just recommended: pnpm@11.9.0 (pinned in the root
# package.json) imports the `node:sqlite` built-in, which doesn't exist before
# Node 22.5 — `pnpm install` fails outright on node:20 with ERR_UNKNOWN_BUILTIN_MODULE.
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    libssl3 ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@11.9.0 --activate

COPY --from=leo-builder /usr/local/cargo/bin/leo /usr/local/bin/leo
RUN chmod +x /usr/local/bin/leo && leo --version

WORKDIR /app

# Full workspace, not a cherry-picked subset: `pnpm install --frozen-lockfile`
# validates every workspace member declared in pnpm-workspace.yaml against
# pnpm-lock.yaml, so apps/console needs to be present even though this image
# never runs it — .dockerignore still keeps node_modules/.next/.turbo/.git
# out of the build context.
COPY . .
RUN pnpm install --frozen-lockfile

WORKDIR /app/apps/prover-service

# No `tsc`-compiled dist/: @warrant/sdk's package.json "main" points at
# ./src/index.ts (no build step exists for packages/sdk or packages/shared),
# so a compiled dist/server.js would fail to resolve that import under plain
# Node. tsx is what's been used and validated all session — reuse it.
CMD ["npx", "tsx", "src/server.ts"]
