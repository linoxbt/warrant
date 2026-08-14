# Warrant

**Prove a decision followed a certified policy — without revealing the applicant's data, the model, or the full ruleset.**

Built for the Aleo Hackathon, AI × Privacy track.

> **Status: all three circuit patterns are live.** Threshold, eligibility, and weighted-scoring policies each compile, run, and generate real local proofs via the Leo CLI (~20–55s per proof). The full prove → publish → verify flow works end-to-end, including the tamper-detection case. See [`docs/demo-script.md`](docs/demo-script.md) for the live walkthrough and [`docs/architecture.md`](docs/architecture.md) for the full technical writeup.

## Table of contents

- [What this is (and isn't)](#what-this-is-and-isnt)
- [Why this, not zkML](#why-this-not-zkml)
- [Architecture](#architecture)
- [The three circuit patterns](#the-three-circuit-patterns)
- [Packages](#packages)
- [Running locally](#running-locally)
- [prover-service API](#prover-service-api)
- [Deploying](#deploying)
- [Privacy claim, precisely stated](#privacy-claim-precisely-stated)
- [Verification claim, precisely stated](#verification-claim-precisely-stated)
- [What's real vs. what's a deliberate placeholder](#whats-real-vs-what-a-deliberate-placeholder)
- [Troubleshooting](#troubleshooting)
- [Further reading](#further-reading)

## What this is (and isn't)

Warrant is **not** a zkML framework — it does not prove what an AI model "thought." It proves that a specific, certified, auditable rule (a threshold, an eligibility check, a weighted score) was correctly applied to a specific case. That's a narrower, achievable claim, and it's the part of "AI decision compliance" that regulators actually ask for: not "explain the model," but "show the rule was applied correctly, on the record, to this case."

## Why this, not zkML

Proving what a neural network "thought" (zkML) is an open research problem — expensive circuits, brittle to model updates, and still doesn't answer the question a regulator or auditor actually asks. Warrant targets a narrower, already-achievable claim: **a certified, human-readable rule was applied correctly to a specific case, and the applicant's underlying data never left their machine.** Three rule shapes cover a large share of real automated-decision policy:

- **Threshold** — "is this value within an approved range?" (loan minimums, age gates, income floors)
- **Eligibility** — "is this category a member of an approved set?" (approved jurisdictions, licensed categories)
- **Weighted scoring** — "does a weighted combination of factors land in an approved bucket?" (risk tiers, credit-adjacent scoring)

Each is a real Leo circuit, not a mock — see [The three circuit patterns](#the-three-circuit-patterns) below for exact public/private inputs.

## Architecture

```
Policy Issuer ──certify──▶ Policy Registry (local JSON mirror; see note below)
                                   │
                     policy_hash + circuit reference
                                   ▼
console (/policies, /prove) ──private input──▶ Decision Wrapper SDK ──▶ real local proof (leo execute)
        (localhost only)                                                        │
                                                                                  ▼
                                                          console (/verify, /records/[id]) — verify only
                                                     checks proof's program identity +
                                                     policy_hash against the registry
```

One Next.js app (`apps/console`) serves both roles behind a shared nav — the operator flow (`/`, `/policies/[policyId]/prove`) and the auditor flow (`/verify`, `/records/[recordId]`) — since both talk to the same `prover-service` and neither needs a separately deployed origin.

Composition between the registry and the three compliance circuits is **off-chain by design**: each circuit independently emits its `policy_hash` as a public output, and `verify()` checks that against what the registry certified for that policy — rather than relying on Leo's cross-program static-call/finalize-mapping features, which were the least-verified part of the toolchain for this build. This is also what makes the tamper-detection demo work: swapping in a real proof from the *wrong* circuit is caught because the proof's own `program`/`function` identity doesn't match what the policy requires — not because of a UI-level check.

**Registry state model**: `policy_registry.aleo` exists as a real Leo program (compiles, proves) with `register_policy`/`publish_record` transitions, but its mapping writes aren't persisted anywhere in this build since that requires a running Aleo devnet, which is out of scope here (local proving only). The registry's actual source of truth is a local JSON store maintained by the SDK. The compliance *circuits* — where the real privacy/proof claims live — are unaffected by this and produce genuine local proofs regardless.

## The three circuit patterns

| Pattern | Circuit | Entry function | Private inputs | Public inputs | Public output | Proving time (measured) |
|---|---|---|---|---|---|---|
| A — Threshold | `threshold_policy_v1.aleo` | `check_threshold` | `applicant_value: u64`, `salt: field` | `min_bound`, `max_bound: u64`, `declared_pass: bool`, `policy_hash: field` | `(pass: bool, input_commitment: field, policy_hash: field)` | ~21s |
| B — Eligibility | `eligibility_policy_v1.aleo` | `check_eligibility` | `leaf_value: field`, `salt: field`, `path: MerklePath3` (depth-3, 8 leaves) | `merkle_root`, `declared_eligible: bool`, `policy_hash: field` | `(eligible: bool, input_commitment: field, policy_hash: field)` | ~23–25s |
| C — Weighted scoring | `scoring_policy_v1.aleo` | `check_score` | `factors: Factors` (4× `u32`), `salt: field` | `weights: Weights`, `bounds: BucketBounds`, `declared_bucket: u8`, `policy_hash: field` | `(bucket: u8, input_commitment: field, policy_hash: field)` | ~20–35s |

All three follow the same shape: the private witness is checked against a publicly-certified rule inside the circuit (`assert_eq(actual, declared)`), so a prover cannot produce *any* valid proof for a false claim — confirmed at both `leo run` (no proof) and `leo execute` (real proof) — and every circuit hashes its private input plus a random `salt` into a public `input_commitment` so the SDK can reference "this exact private input" later without ever storing the value itself.

Pattern B's Merkle tree uses an **order-independent pairwise combine** (`hash(min(a,b), max(a,b))`), so no left/right position bits are needed in the witness — a real simplification versus a positional tree, at the cost of proving only *set membership*, not membership at a specific position (exactly what "categorical eligibility" needs). The SDK never reimplements Aleo's Poseidon2 hashing in TypeScript: the entire tree is built by shelling out to `leo run` on the same `leaf_hash`/`pair_hash` entry points the real circuit uses, so the tree-builder and the circuit are provably using the identical hash function by construction. Proving time varies noticeably (~20s to ~55s for the same operation) depending on host load — real variance, not a code issue; see [`docs/demo-script.md`](docs/demo-script.md) for how the live demo handles it.

## Packages

| Path | What it is |
|---|---|
| `contracts/` | Leo workspace — `policy_registry`, `threshold_policy_v1` (Pattern A), `eligibility_policy_v1` (Pattern B), `scoring_policy_v1` (Pattern C) |
| `packages/sdk` | `@warrant/sdk` — Decision Wrapper SDK: `getPolicy`, `proveCompliance`, `publishRecord`, `verify` |
| `packages/shared` | Shared TS types, category/pattern catalog, demo preset constants |
| `apps/prover-service` | Local Node/Express service that shells out to the `leo` CLI — the only process that ever touches private applicant data |
| `apps/console` | The frontend (Next.js 15 / React 19) — operator flow (pick a certified policy, enter private input, get a decision + real proof) and auditor flow (verify a compliance record, no private data required), both in one app behind a shared nav |

## Running locally

**Prerequisites**: Node 20+, [pnpm](https://pnpm.io) 11.9.0 (pinned via `packageManager` in `package.json`), the `leo` CLI pinned to **v4.4.1** (`cargo install leo-lang@4.4.1` — see [`docs/leo-syntax-notes.md`](docs/leo-syntax-notes.md) for why the pin matters), and outbound internet access.

```bash
pnpm install
pnpm contracts:build   # leo build across all 4 Leo programs
pnpm seed               # seeds 3 certified policies (one per pattern) + demo record fixtures
pnpm stack:up            # boots prover-service + console
```

- prover-service: http://localhost:4101
- console: http://localhost:4200 (`/` policy grid + prove flow, `/verify` + `/records/[id]` auditor flow)

Stop the stack with `pnpm stack:down`. Other useful root scripts: `pnpm build` / `pnpm test` / `pnpm typecheck` / `pnpm lint` (all Turborepo tasks, run across every workspace member).

`leo execute` fetches the current consensus version and `global_state_root` from a live Aleo endpoint even for local, non-broadcast proving — this app's proving still depends on outbound internet reachability (see `docs/leo-syntax-notes.md`). Confirm the stack is healthy with:

```bash
curl http://localhost:4101/api/health   # {"ok":true}
```

## prover-service API

`apps/prover-service` is the only process that ever touches private applicant data, and only over `localhost`. Endpoints:

| Method & path | Purpose | Body / params |
|---|---|---|
| `GET /api/health` | Liveness check | — |
| `GET /api/policies` | List all certified policies | — |
| `GET /api/policies/:policyId` | Get one certified policy | — |
| `POST /api/prove` | Run the circuit for `policyId` against a private input, return a real local proof | `{ policyId, privateInput: { pattern: "threshold" \| "eligibility" \| "scoring", ... }, declaredOutput? }` |
| `POST /api/publish` | Publish a proof as a compliance record | `{ policyId, proof }` |
| `GET /api/records` | List all published records | — |
| `GET /api/records/:recordId` | Get one record | — |
| `GET /api/verify/:recordId` | Structural/binding verification of a record | — |

`privateInput.pattern` selects the circuit and shapes the rest of the payload: `{ pattern: "threshold", applicantValue: number }`, `{ pattern: "eligibility", leafValue: string }`, or `{ pattern: "scoring", factors: [number, number, number, number] }`.

## Deploying

`apps/console` has a `netlify.toml` and deploys as a standard Next.js site — set `apps/console` as the "Package directory" in Netlify's monorepo settings and leave "Base directory" unset so `pnpm install` still resolves the workspace correctly.

**`apps/prover-service` cannot run on Netlify.** It shells out to the `leo` CLI and each proof takes 20–55s — well past Netlify Functions' execution limits, and there's no way to install the `leo` binary in that environment. It deploys instead to **Railway**, via the Dockerfile-based build declared in `railway.json` at the repo root:

- **Build context is the repo root**, not `apps/prover-service/` — the Dockerfile needs sibling paths (`contracts/`, `packages/sdk`, `packages/shared`) copied in at the relative depths `packages/sdk/src/contractsPath.ts` expects. In Railway's service settings, the root directory should be `.` with `dockerfilePath` set to `apps/prover-service/Dockerfile` (already configured in `railway.json`).
- The image is a two-stage build: stage 1 compiles `leo-lang@4.4.1` from source on `rust:1-bookworm` (pinned to match every circuit in this repo — see `docs/leo-syntax-notes.md`); stage 2 is a `node:20-bookworm-slim` runtime that copies the compiled `leo` binary in. The runtime stage must install `libssl3` and `ca-certificates` explicitly — the slim base image doesn't ship them by default, but `leo` dynamically links `libssl.so.3`/`libcrypto.so.3` and `leo execute` makes outbound HTTPS calls to a live Aleo endpoint.
- There's no `tsc`-compiled `dist/`: `@warrant/sdk`'s `package.json` `"main"` points at `./src/index.ts` directly, so the container runs the service via `tsx` rather than plain `node`.
- Railway's healthcheck hits `/api/health`.

Once deployed, set `NEXT_PUBLIC_PROVER_SERVICE_URL` in the Netlify site's environment variables to point at the Railway URL. Without that, the deployed frontend defaults to `http://localhost:4101` and won't be able to reach a prover.

## Privacy claim, precisely stated

Private applicant data (income, jurisdiction code, scoring factors) is sent only to `localhost` (the `prover-service` process on the same machine) — never to a remote server, never to the chain, never logged. Proof generation happens via a local Leo CLI subprocess, not in-browser WASM, so the precise claim is "never leaves this machine," not "never leaves the browser tab."

## Verification claim, precisely stated

`verify()` performs **structural/binding verification**: it confirms the stored proof's transaction actually came from the circuit program certified for the given policy, that the declared `policy_hash` matches the registry, and that a well-formed Aleo proof is present. This is exactly what the tamper-detection demo needs and is genuinely proof-bound, not a UI-only check — but it stops short of full SNARK re-verification against the verifying key (which would require the `@provablehq/sdk` WASM verifier), so a sufficiently sophisticated forgery of the transaction JSON's metadata fields, independent of a real proof, is not modeled here. Full re-verification is a natural next step, not attempted in this build.

## What's real vs. what's a deliberate placeholder

- **Real**: all three Leo circuits, their local proofs, the SDK's proof generation and tamper-detection, the full prove → publish → verify HTTP flow, both frontend consoles.
- **Placeholder**: `policyHash` values are stable per-policy identifiers, not genuine hashes of compiled bytecode; the registry has no live on-chain persistence (see above); `verify()` is structural, not full SNARK re-verification.

## Troubleshooting

- **`leo: error while loading shared libraries: libssl.so.3`** — seen when running the `leo` binary in a glibc runtime image that doesn't ship OpenSSL by default (e.g. `node:*-bookworm-slim`). Install `libssl3` (and `ca-certificates`, since `leo execute` calls out to a live endpoint) in that image.
- **`leo execute` hangs or fails with a network error** — it fetches consensus version and `global_state_root` from a live Aleo endpoint even for local, non-broadcast proving. Check outbound internet access from wherever `leo` is actually running (including in a deployed container).
- **First proof on a fresh machine is slow** — the first `leo execute` per machine downloads ~3MB of universal SRS proving parameters to `~/.aleo/resources/`, then caches them. Run a warm-up proof before measuring or demoing.
- **`pnpm install --frozen-lockfile` fails in the prover-service Docker build** — the build context must be the repo root (all workspace members present), not `apps/prover-service/`; see [Deploying](#deploying).

## Further reading

- [`docs/architecture.md`](docs/architecture.md) — full technical writeup: data flow, SDK internals, registry model, security/privacy model in depth.
- [`docs/demo-script.md`](docs/demo-script.md) — the 5-beat, ~4-minute live demo script.
- [`docs/video-script.md`](docs/video-script.md) — 3-minute submission video script.
- [`docs/leo-syntax-notes.md`](docs/leo-syntax-notes.md) — running log of Leo/Aleo syntax and toolchain findings verified against the real compiler, including everything that shaped the circuit designs above.
