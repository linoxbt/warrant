# Warrant — Architecture

Technical deep-dive for engineers evaluating or extending this build. For the pitch-level summary see the [README](../README.md); for toolchain-specific findings see [`leo-syntax-notes.md`](leo-syntax-notes.md).

## 1. System overview

Warrant has four moving pieces:

1. **Leo circuits** (`contracts/`) — the actual zero-knowledge programs. Compiled and proved by the real `leo` CLI (v4.4.1), not simulated.
2. **`@warrant/sdk`** (`packages/sdk`) — a Node/TypeScript library that shells out to `leo`, manages the local policy/record store, and implements structural verification.
3. **`prover-service`** (`apps/prover-service`) — a thin Express HTTP wrapper around the SDK. The only process that ever receives private applicant data, and only over `localhost`.
4. **One Next.js frontend** (`apps/console`) — serves both the operator flow (`/`, `/policies/[policyId]/prove`: enter private input, get a proof) and the auditor flow (`/verify`, `/records/[recordId]`: verify a published record, no private data involved), behind a shared nav.

```
┌─────────────────┐        ┌──────────────────────┐        ┌──────────────────┐
│  console         │──POST──▶     prover-service    │──spawn──▶     leo CLI      │
│  (operator flow) │ /prove │  (Express, localhost) │ execute│ (real ZK proof)  │
└─────────────────┘        └──────────┬───────────┘        └──────────────────┘
                                       │ writes
                                       ▼
                          packages/sdk/.local-store/*.json
                             (policies.json, records.json)
                                       ▲
                                       │ reads
┌─────────────────┐        ┌──────────┴───────────┐
│  console         │──GET───▶     prover-service    │
│  (auditor flow)  │/verify │   verify(recordId)    │
└─────────────────┘        └───────────────────────┘
```

## 2. The circuits (`contracts/`)

Four Leo programs, built as a `leo` workspace (`contracts/workspace.json`). All target `leo` v4.4.1 — see [`leo-syntax-notes.md`](leo-syntax-notes.md) for the syntax that pin was necessary for (no `transition` keyword, `Final`-typed returns for mapping writes, struct visibility rules, etc.).

### `threshold_policy_v1.aleo` — Pattern A

`check_threshold(applicant_value: u64, salt: field, public min_bound: u64, public max_bound: u64, public declared_pass: bool, public policy_hash: field) -> (public bool, public field, public field)`

Asserts `min_bound <= applicant_value <= max_bound` equals the prover's `declared_pass` claim, then returns `(declared_pass, input_commitment, policy_hash)`. `input_commitment = Poseidon2::hash_to_field({ applicant_value, salt })`.

### `eligibility_policy_v1.aleo` — Pattern B

`check_eligibility(leaf_value: field, salt: field, path: MerklePath3, public merkle_root: field, public declared_eligible: bool, public policy_hash: field) -> (public bool, public field, public field)`

Recomputes a depth-3 (8-leaf) Merkle root from `leaf_value` and a 3-element sibling path, using an **order-independent** pairwise hash: `hash_pair(a, b) = Poseidon2::hash_to_field({ lo: min(a,b), hi: max(a,b) })`. This means the witness carries no left/right position bits — a real simplification, at the cost of proving only *set membership*, not membership at a specific tree position. Two extra entry points, `leaf_hash` and `pair_hash`, exist purely so off-chain tooling (the SDK's tree builder) can compute tree values with the identical hash logic the circuit itself uses — see §3.3.

### `scoring_policy_v1.aleo` — Pattern C

`check_score(factors: Factors, salt: field, public weights: Weights, public bounds: BucketBounds, public declared_bucket: u8, public policy_hash: field) -> (public u8, public field, public field)`

Computes `sum = Σ factors[i] * weights[i]` (widened to `u64` to avoid overflow) and buckets it against three public boundaries into `{0,1,2,3}`, asserting the result matches `declared_bucket`.

### `policy_registry.aleo`

Real, compiling, provable Leo program with two mapping-writing entry points, `register_policy` and `publish_record`, each returning `Final` and delegating the actual `mapping.set(...)` call to a top-level `final fn` (required syntax for mapping writes in this Leo version — see §"Confirmed: mapping-writing function syntax" in `leo-syntax-notes.md`). **Its mapping writes are never persisted in this build** — that requires broadcasting to a running Aleo devnet, which is out of scope for local-only proving. It compiles and proves like the other three circuits; it just isn't the actual source of truth for policy/record state (see §3.2).

### Shared design choices across all three compliance circuits

- **A `salt: field` private input plus `Poseidon2::hash_to_field` on a struct** is the commitment scheme everywhere — never a bare hash of the raw value, so the commitment can be publicly disclosed without a dictionary/rainbow-table attack on a small input domain (e.g. income values, category codes).
- **`assert_eq(actual, declared)` is the actual enforcement mechanism**, confirmed against the real compiler at both `leo run` (no proof) and `leo execute` (real proof): a prover cannot generate *any* valid execution for a `declared` value that doesn't match what the circuit computes from the private witness. This is the literal mechanism behind the tamper-detection demo, not a UI convention.
- **No JS-side reimplementation of Poseidon2.** Aleo/snarkVM's Poseidon2 parameterization (BLS12-377-based) doesn't match common JS libraries like `poseidon-lite` (BN254-parameterized, circomlib-derived), and reverse-engineering the exact struct field-encoding/domain-separation was out of scope. Anywhere the SDK needs a hash — building the eligibility Merkle tree — it shells out to `leo run` on the circuit's own hash entry points instead (§3.3).

## 3. `@warrant/sdk`

### 3.1 `LeoRunner` (`leoRunner.ts`)

Thin wrapper around the `leo` CLI via `child_process.execFile`, scoped to one program directory (`contracts/<program>/`) per call:

- `build(programDir)` → `leo build`
- `run(programDir, transition, args)` → `leo run` — fast, proof-less, used for sanity checks and (for eligibility) tree construction.
- `executeAndProve(programDir, transition, args, retries = 3)` → `leo execute <transition> ... --print --yes` — **never passes `--broadcast`**; this is local-only proving. Retries up to 3 times on transient network errors (`leo execute` still makes read-only calls to a live Aleo endpoint to fetch consensus version and `global_state_root`, embedded in the transaction, even though nothing is submitted).

Uses Leo's documented local-devnet test private key by default (`APrivateKey1zkp8CZ...`) — not a production secret, safe only because nothing is ever broadcast.

### 3.2 Policy & record storage (`policies/registry.ts`, `records.ts`)

Both are flat JSON files under `packages/sdk/.local-store/` (`policies.json`, `records.json`), read/written directly with `node:fs` — no database, no on-chain reads. This is the registry's actual source of truth in this build, standing in for what would otherwise be `policy_registry.aleo`'s on-chain mappings. `records.ts` generates record IDs as `rec_<16 hex chars>` (`crypto.randomBytes(8)`).

### 3.3 Per-pattern proving (`policies/threshold.ts`, `eligibility.ts`, `scoring.ts`)

Each wraps `LeoRunner.executeAndProve` for its circuit and returns a `ProveComplianceResult` (`{ proof, policyHash, declaredOutput, inputCommitment, provingTimeMs }`). `threshold.ts` also exports `previewThreshold` — a pure-TS, no-proof pass/fail preview so the operator UI can show a live client-side preview as the applicant value is typed, before any proof is generated.

`eligibility.ts` is the one with real complexity: building the depth-3 Merkle tree requires 11 sequential `leo run` calls (one hash per internal node) if done from scratch on every proof — measured at 20–50s of *pure overhead* on top of the real proof, pushing total latency up to 78s in the initial implementation. Fixed by precomputing and caching the tree's levels in `EligibilityParams.treeLevels` at seed time (`scripts/seed_demo_policy.ts`); `proveEligibility` reads the cached tree directly and only falls back to a live rebuild if no cache is present.

### 3.4 `proveCompliance` (`index.ts`)

The SDK's main entry point. Dispatches on `PrivateInput.pattern` (`"threshold" | "eligibility" | "scoring"`) to the matching per-pattern function above. This — plus `getPolicy`, `publishRecord`, and `verify` — is the entire public surface `prover-service` calls into.

### 3.5 `verify()` (`verify.ts`)

**Structural/binding verification**, not full SNARK re-verification. Given a `recordId`, it:

1. Loads the record and its referenced policy from local storage.
2. Checks `record.policyHash === policy.policyHash`.
3. Parses the record's stored proof (the transaction JSON `leo execute --print` produced) and checks `transaction.execution.transitions[0].program === policy.circuitProgram` and `...function === ` the entry function expected for that policy's pattern (`check_threshold` / `check_eligibility` / `check_score`).
4. Checks a well-formed proof string is present (`transaction.execution.proof` starts with `"proof1"`).

Any failure produces `verdict: "NOT_COMPLIANT"` with human-readable `reasons`. This is exactly what catches the demo's tamper case — a real proof from `scoring_policy_v1.aleo::check_score` relabeled as belonging to a threshold policy fails step 3 because the proof's actual program/function identity doesn't match what the policy requires. It does **not** re-verify the SNARK itself against the verifying key (that needs `@provablehq/sdk`'s WASM verifier — not built here), so a sufficiently sophisticated forgery of the transaction JSON's metadata fields, independent of a real proof, isn't modeled.

## 4. `prover-service`

A ~80-line Express app (`apps/prover-service/src/server.ts`) with seven routes — see the [README's API table](../README.md#prover-service-api) for the full list. Two things worth calling out:

- **It's the privacy boundary.** `POST /api/prove` is the only route that receives private data (`req.body.privateInput`), and it's a straight passthrough into `proveCompliance` — no logging, no persistence of the raw input, nothing forwarded anywhere else. The comment directly above that handler in `server.ts` states this explicitly as an invariant, not an implementation detail.
- **No build step at runtime.** `@warrant/sdk`'s `package.json` `"main"` field points at `./src/index.ts` (TypeScript source, not a compiled `dist/`), so the service runs via `tsx` in both dev (`tsx watch`) and the deployed Docker image (`npx tsx src/server.ts`) rather than `node dist/server.js`.

## 5. Deployment topology

- **`console`** → Netlify, a standard Next.js site with its own `netlify.toml`.
- **`prover-service`** → Railway, Docker-based (`railway.json` at repo root + `apps/prover-service/Dockerfile`), because it shells out to `leo` (no WASM path, no serverless-function-compatible runtime) and each proof takes 20–55s, past Netlify Functions' execution limit. The Dockerfile is a two-stage build — see the [README's Deploying section](../README.md#deploying) for the exact stages and the `libssl3` runtime dependency that isn't included by `node:*-bookworm-slim` by default.
- The two deployment targets are wired together at the frontend's build/runtime via `NEXT_PUBLIC_PROVER_SERVICE_URL`.

## 6. Security & privacy model, precisely

| Claim | What's actually true |
|---|---|
| "Private data never leaves this machine" | True at the process level: `prover-service` is the only thing that receives it, over `localhost` only, never logged, never persisted beyond the in-memory request. It's a local Node subprocess calling a local CLI binary — not in-browser WASM, so the precise claim is "never leaves this machine," not "never leaves the browser tab." |
| "A tampered record is caught" | True, and cryptographically enforced (§2, `assert_eq` + §3.5 program/function identity check) — not a UI-level convention. |
| "The policy registry is on-chain" | **False in this build.** `policy_registry.aleo` compiles and proves, but nothing is ever broadcast to a devnet; the actual source of truth is `packages/sdk/.local-store/policies.json`. |
| "`policyHash` is a hash of the compiled circuit" | **False.** It's a stable per-policy string identifier, not a genuine bytecode hash. What actually enforces correctness is the circuit's own constraints plus `verify()`'s program-identity check — not `policyHash` matching alone. |
| "`verify()` fully re-verifies the SNARK" | **False.** It's structural/binding verification only (§3.5). Full re-verification against the verifying key would need `@provablehq/sdk`'s WASM verifier — a natural next step, not attempted here. |

## 7. Known limitations / natural next steps

1. **Live devnet persistence** for `policy_registry.aleo`'s mappings, replacing the local JSON store as source of truth.
2. **Genuine bytecode-hash `policyHash`** instead of a stable identifier.
3. **Full SNARK re-verification** in `verify()` via `@provablehq/sdk`'s WASM verifier.
4. **`policy_registry` test coverage** — currently a placeholder; the three compliance circuits have real assertions (`contracts/*/tests/`).
5. **Positional Merkle proofs** for Pattern B, if a future policy needs to prove membership *at* a specific position, not just *in* the set.
