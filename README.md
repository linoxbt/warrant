# Warrant

**Prove a decision followed a certified policy — without revealing the applicant's data, the model, or the full ruleset.**

Built for the Aleo Hackathon, AI × Privacy track.

> **Status: all three circuit patterns are live.** Threshold, eligibility, and weighted-scoring policies each compile, run, and generate real local proofs via the Leo CLI (~20–23s per proof). The full prove → publish → verify flow works end-to-end, including the tamper-detection case. See `docs/demo-script.md`.

## What this is (and isn't)

Warrant is **not** a zkML framework — it does not prove what an AI model "thought." It proves that a specific, certified, auditable rule (a threshold, an eligibility check, a weighted score) was correctly applied to a specific case. That's a narrower, achievable claim, and it's the part of "AI decision compliance" that regulators actually ask for.

## Architecture

```
Policy Issuer ──certify──▶ Policy Registry (local JSON mirror; see note below)
                                   │
                     policy_hash + circuit reference
                                   ▼
Decision System ──private input──▶ Decision Wrapper SDK ──▶ real local proof (leo execute)
        (localhost only)                                            │
                                                                      ▼
                                                          Auditor Portal (verify only)
                                                     checks proof's program identity +
                                                     policy_hash against the registry
```

Composition between the registry and the three compliance circuits is **off-chain by design**: each circuit independently emits its `policy_hash` as a public output, and `verify()` checks that against what the registry certified for that policy — rather than relying on Leo's cross-program static-call/finalize-mapping features, which were the least-verified part of the toolchain for this build. This is also what makes the tamper-detection demo work: swapping in a real proof from the *wrong* circuit is caught because the proof's own `program`/`function` identity doesn't match what the policy requires — not because of a UI-level check.

**Registry state model**: `policy_registry.aleo` exists as a real Leo program (compiles, proves) with `register_policy`/`publish_record` transitions, but its mapping writes aren't persisted anywhere in this build since that requires a running Aleo devnet, which is out of scope here (local proving only). The registry's actual source of truth is a local JSON store maintained by the SDK. The compliance *circuits* — where the real privacy/proof claims live — are unaffected by this and produce genuine local proofs regardless.

## Packages

| Path | What it is |
|---|---|
| `contracts/` | Leo workspace — `policy_registry`, `threshold_policy_v1` (Pattern A), `eligibility_policy_v1` (Pattern B), `scoring_policy_v1` (Pattern C) |
| `packages/sdk` | `@warrant/sdk` — Decision Wrapper SDK: `getPolicy`, `proveCompliance`, `publishRecord`, `verify` |
| `packages/shared` | Shared TS types, category/pattern catalog, demo preset constants |
| `apps/prover-service` | Local Node/Express service that shells out to the `leo` CLI — the only process that ever touches private applicant data |
| `apps/decision-console` | Operator console — pick a certified policy, enter private input, get a decision + real proof |
| `apps/auditor-portal` | Auditor console — verify a compliance record against its certified policy, no private data required |

## Running locally

```bash
pnpm install
pnpm contracts:build   # leo build across all 4 Leo programs
pnpm seed               # seeds 3 certified policies (one per pattern) + demo record fixtures
pnpm stack:up            # boots prover-service + both frontends
```

- prover-service: http://localhost:4101
- decision-console: http://localhost:4200
- auditor-portal: http://localhost:4300

Requires the `leo` CLI (`cargo install leo-lang`) and outbound internet access — `leo execute` fetches the current consensus version and `global_state_root` from a live Aleo endpoint even for local, non-broadcast proving (see `docs/leo-syntax-notes.md`).

## Deploying

`apps/decision-console` and `apps/auditor-portal` each have a `netlify.toml` and deploy as standard Next.js sites — set that app's directory as the "Package directory" in Netlify's monorepo settings and leave "Base directory" unset so `pnpm install` still resolves the workspace correctly.

**`apps/prover-service` cannot run on Netlify.** It shells out to the `leo` CLI and each proof takes 20-55s — well past Netlify Functions' execution limits, and there's no way to install the `leo` binary in that environment. Deploy it separately (a VPS, Railway, Fly.io — anywhere that can run a persistent Node process with the Leo CLI installed), then set `NEXT_PUBLIC_PROVER_SERVICE_URL` in each Netlify site's environment variables to point at it. Without that, the deployed frontends default to `http://localhost:4101` and won't be able to reach a prover.

## Privacy claim, precisely stated

Private applicant data (income, jurisdiction code, scoring factors) is sent only to `localhost` (the `prover-service` process on the same machine) — never to a remote server, never to the chain, never logged. Proof generation happens via a local Leo CLI subprocess, not in-browser WASM, so the precise claim is "never leaves this machine," not "never leaves the browser tab."

## Verification claim, precisely stated

`verify()` performs **structural/binding verification**: it confirms the stored proof's transaction actually came from the circuit program certified for the given policy, that the declared `policy_hash` matches the registry, and that a well-formed Aleo proof is present. This is exactly what the tamper-detection demo needs and is genuinely proof-bound, not a UI-only check — but it stops short of full SNARK re-verification against the verifying key (which would require the `@provablehq/sdk` WASM verifier), so a sufficiently sophisticated forgery of the transaction JSON's metadata fields, independent of a real proof, is not modeled here. Full re-verification is a natural next step, not attempted in this build.

## What's real vs. what's a deliberate placeholder

- **Real**: all three Leo circuits, their local proofs, the SDK's proof generation and tamper-detection, the full prove → publish → verify HTTP flow, both frontend consoles.
- **Placeholder**: `policyHash` values are stable per-policy identifiers, not genuine hashes of compiled bytecode; the registry has no live on-chain persistence (see above); `verify()` is structural, not full SNARK re-verification.
