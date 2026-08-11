# Leo syntax notes — verified vs. assumed

Running log of what's been confirmed against real docs/compiler output vs. what's still an assumption. Update this as circuits are written; do not trust the source hackathon doc's pseudocode as accurate Leo syntax.

## Confirmed

- **Installed version**: leo-lang v4.4.1 (matches `cargo install leo-lang`'s resolved version; snarkvm v4.9.0 as its core dependency).
- **`leo execute` flags** (docs.leo-lang.org/cli/execute + cli_overview): `--print` prints the transaction to stdout; `--broadcast` sends it to a network (we never pass this — local proving only); `--save <dir>` saves the transaction to a directory; `--skip-execute-proof` skips proof generation (testing only, never used for real demo proofs); transactions without proofs cannot be broadcast.
- **Workspaces** (docs.aleo.org workspaces page, indexed via search): `leo new` scaffolds a workspace with an empty `members` array in `workspace.json`. Members are paths to directories containing a standard Leo package (own `program.json` + `src/main.leo`); glob entries (e.g. `contracts/*`) are supported and picked up automatically; literal entries resolve before globs; members are deduplicated by canonical path.
- **Dependency management** (docs.leo-lang.org/guides/dependencies):
  - Network dep: `leo add credits.aleo --network` → program.json entry `{"name": "credits.aleo", "location": "network", "network": "testnet", "path": null}`.
  - Local dep: `leo add my_library.aleo --local <path>` → `{"name": "my_library.aleo", "location": "local", "path": "./path/to/my_library"}`.
  - Workspace dep: `leo add --workspace <member>` / `-w <member>` (also `--dev` variant) — resolves the member by directory name or program name at build time, converting to a local path automatically. Exact program.json shape for this case not yet observed directly; treat as analogous to the local-dependency shape with `location: "workspace"`.
  - Git dep: `leo add my_library --git <url> [--branch|--tag|--rev]`.
  - Usage: `import <program>.aleo;` before the program declaration.
- **v4.4.0 breaking changes** (GitHub releases): items are private by default, `export` needed for cross-file/cross-unit visibility; `self.caller`/`block.height` direct accessors replaced by `std::ctx`/`std::prog` helper modules; cross-program **state writes** in `final fn` are rejected, but **read-only cross-program calls are permitted**; `Self` is a reserved identifier.

## Confirmed against the real installed compiler (leo 4.4.1) — ground truth, supersedes anything above

Verified by actually scaffolding, building, running, and executing a throwaway `hello.aleo` program on this machine.

- **No `transition` keyword.** Leo 4.4.1 unifies everything under `fn`. Entry points are just `fn` declared inside the `program` block. `leo new hello` generates:
  ```leo
  program hello.aleo {
      @noupgrade
      constructor() {}

      fn main(public a: u32, b: u32) -> u32 {
          let c: u32 = a + b;
          return c;
      }
  }
  ```
  Every program needs a `constructor()` block (annotated `@noupgrade` to disable upgrades, or `@admin(address=...)`/`@checksum(...)`/`@custom` otherwise). Parameters are private by default; `public` marks a parameter as public. No `async transition`/`Future`/`finalize` syntax was needed for this simple case — revisit when `policy_registry.leo`'s mapping writes are built, since mapping-mutating functions may need different qualifiers (unconfirmed yet, check by writing a minimal mapping-writing program and reading the compiler's own error/hint text if the plain-`fn` form is rejected).
  `program.json` fields actually generated: `program`, `version`, `description`, `license`, `leo` (compiler version pin), `dependencies` (null or array), `dev_dependencies`.
- **`leo execute` requires live network access even for local-only proving.** Confirmed: `--network testnet --endpoint https://api.explorer.provable.com/v1 --private-key <key> --print --yes` (no `--broadcast`) successfully produced a real proof and printed the full transaction JSON without submitting anything — but it does make outbound HTTP calls to fetch the consensus version and the network's current `global_state_root`, which gets embedded in the transaction. This app's local proving still depends on outbound internet reachability to a real Aleo endpoint (mainnet/testnet explorer API), even though nothing is broadcast. If the demo machine loses internet access, this breaks — no fully airgapped proving path was found in the CLI flags.
  - Use the standard local-devnet test key for demo purposes: `APrivateKey1zkp8CZNn3yeCseEtxuVPbDCwSyhGW6yZKUYKfgXmcpoGPWH` (documented by Leo itself as the recommended local-devnet key; not a production secret).
  - Set `NETWORK`, `ENDPOINT`, `PRIVATE_KEY` as env vars (or a `.env` file in the program directory) to avoid repeating these flags on every SDK-driven `leo execute` call.
  - First run per machine downloads ~3MB of universal SRS proving parameters to `~/.aleo/resources/`; cached after that.
  - Every `execute` also generates and proves an implicit `credits.aleo/fee_public` transition alongside the target program's transition — this is just transaction structure, not an actual balance spend, since nothing broadcasts.
- **Measured proving time**: ~35s wall-clock for a trivial single-constraint `main(a, b) -> a+b` program (hello-world), end-to-end (compile + prove target transition + prove fee transition), with proving parameters already cached locally. This is the floor, not the ceiling.
- **`threshold_policy_v1.check_threshold` (Pattern A, real circuit) measured at ~21s** wall-clock per proof once its larger proving parameters (powers-of-beta-17, ~12MB total) were cached. Slightly larger circuit than hello-world (struct + Poseidon2 hash + boolean comparisons) but comparable proving time — the fee-transition proof dominates total wall time for circuits this small. Use ~20-35s as the working assumption for the demo UI's proving-time indicator until Patterns B/C are measured.
- **Struct definitions must be at file top level, not inside the `program { ... }` block.** `program X.aleo { struct Foo {...} }` is rejected with "struct definitions are not allowed inside a program block" — move `struct Foo { ... }` above the `program` declaration.
- **Hash functions take exactly one argument.** `Poseidon2::hash_to_field(x)` — to hash multiple values together, pack them into a struct first (`struct CommitmentInput { a: u64, salt: field }`) and hash the struct value, not `hash_to_field(a, b)` (arity error).
- **Identifiers are capped at 31 bytes.** Long, descriptive test/function names can exceed this — keep names under that limit.
- **`assert_eq` failures reject the entire execution, not just at proof time — confirmed at both `leo run` (fast, no proof) and `leo execute` (real proof) stages.** A prover who tries to submit a `declared_pass`/`declared_output` that doesn't match the circuit's actual computation cannot produce *any* valid execution/proof — this is the concrete mechanism (not just a UI check) behind the "tampered record fails verification" demo beat: you can't fabricate a passing proof for a false claim, full stop.
- **`leo test` runs `@test`-annotated functions in `tests/*.leo`**, importing the target program (`import threshold_policy_v1.aleo;`) and calling `program.aleo::fn(args)`. `@should_fail` marks a test that's expected to panic/error (used to assert the tamper-rejection behavior). Tuple returns are indexed `result.0`, `result.1`, etc.

## Confirmed: mapping-writing function syntax (`policy_registry.leo`)

Ground truth from `docs.leo-lang.org/language/programs_in_practice/functions` plus real compiler iteration:

- `self.caller` **is removed** — use `std::ctx::caller()` instead (the compiler's own error message says this directly).
- **`final fn` declarations go OUTSIDE the `program { ... }` block**, at file top level alongside `struct` definitions — not inside it. They contain the actual `mapping.set(...)`/`mapping.get(...)` on-chain logic and get inlined into the caller's `final { }` block at compile time.
- An entry point (`fn`, declared inside `program { ... }`) that needs to trigger on-chain state changes: (a) computes any off-chain values it needs first (e.g. `std::ctx::caller()`), (b) declares its return type including `Final` (e.g. `-> Final`, or `-> (SomeValue, Final)` if it also returns a normal value), (c) returns a `final { ... }` block as (part of) its return statement — the block's body calls the `final fn`(s) that do the actual mapping writes:
  ```leo
  final fn register_policy_final(policy_id: field, policy_hash: field, category: u8, version: u32, certified: bool, issuer: address) {
      policies.set(policy_id, PolicyMeta { policy_hash, category, version, issuer, certified });
  }

  program policy_registry.aleo {
      mapping policies: field => PolicyMeta;

      fn register_policy(policy_id: field, policy_hash: field, category: u8, version: u32, certified: bool) -> Final {
          let issuer: address = std::ctx::caller();
          return final {
              register_policy_final(policy_id, policy_hash, category, version, certified, issuer);
          };
      }
  }
  ```
  `Final` (capitalized) is a valid return-type keyword in this position; plain `fn`/no-`final`-fn attempts (`Mapping::set` called directly inside a plain `fn`, or wrapping it in a bare `final { ... };` statement without returning it) either get rejected outright or compile successfully at the Leo level but fail snarkVM bytecode validation with "must contain exactly one future output, found 0" — the future genuinely must be threaded through the `return`, not just executed and discarded.
- Both `register_policy` and `publish_record` (policy_registry.aleo) compile, `leo run` correctly, and `leo execute --print` produces real local proofs (~21-22s, same ballpark as Pattern A).
- **Unresolved, low priority**: calling an entry point that returns `Final` from a *different* program's test/caller context needs its own finalize-propagation (`snarkVM diagnostic: Function '...' must contain a finalize block, since it calls '...'`), and the natural-looking `future_var.await()` method wasn't accepted either ("no associated function `await` that takes 0 arguments"). Didn't chase this further since it's a test-harness nicety, not a blocker — `register_policy`/`publish_record` are already validated directly via `leo run`/`leo execute` from the CLI. Worth resolving only if the on-chain-composition stretch goal (calling policy_registry from another program) is attempted.
- **Hash functions**: `std` provides BHP256/512/768/1024, Pedersen64/128, Poseidon2/4/8. Call form for hash-to-field not yet confirmed for this exact version (e.g. `Poseidon2::hash_to_field(x)` vs `hash_to_field_raw`). Confirm from a real compiling snippet before using in `threshold_policy_v1`/`eligibility_policy_v1`.
- **Mapping API**: `mapping name: K => V;`, `.get(key)`, `.get_or_use(key, default)`, `.set(key, value)`, `.remove(key)` — seen in a cheatsheet fetch but not yet confirmed against v4.4.1's actual accepted syntax (may need `async function`/`final fn` context, not a plain transition).
- **Merkle proof struct shape**: no official ProvableHQ example fetched yet (found references to a third-party `lambdaclass/merkletree_leo` repo and the Sealance/ARC-0022 compliant-token pattern in the Provable SDK, but haven't pulled the actual struct). Confirm before writing `eligibility_policy_v1.leo`.
- **Static external calls**: `other.aleo::fn(args)` syntax mentioned in early research but not confirmed against v4.4.1 docs; per the build plan this isn't needed anyway (registry composition is off-chain), so leave unresolved unless the on-chain-composition stretch goal is attempted.

## Pattern B (`eligibility_policy_v1`) — resolved decisively, no JS-side Poseidon needed

The planned "hash-parity check" (hash a value in Leo, hash the same value in TS, diff) turned into a bigger decision: **the SDK does not attempt to replicate Aleo's Poseidon2 hashing in TypeScript at all.** Two things drove this:

1. `Poseidon2::hash_to_field(x)` on a *struct* value (as used for both `input_commitment` and Merkle node combination) depends on Aleo/snarkVM's specific field encoding and domain separation for structs — not something worth reverse-engineering under a 3-day budget, and `poseidon-lite` (circomlib/BN254-parameterized) was never going to match Aleo's BLS12-377-based Poseidon regardless.
2. It isn't necessary: `input_commitment` is always produced as a real circuit *output*, so the SDK just reads it off the execution result rather than needing to independently compute or verify it. For the Merkle tree, the **entire tree (both leaf/node hashing and path construction) is built by shelling out to `leo run` on a throwaway helper program with the exact same `hash_pair`/`leaf_hash` logic as the real circuit** — so tree-builder and circuit are provably using the identical hash function by construction, with no second implementation to keep in sync.

**Tree design** (see `contracts/eligibility_policy_v1/src/main.leo`): fixed depth-3 (8 leaves) for the hackathon demo. Node combination is **order-independent**: `hash_pair(a, b) = Poseidon2::hash_to_field(PairInput { lo: min(a,b), hi: max(a,b) })` — `field` supports `<` and `? :` ternary in Leo, confirmed via a throwaway probe program. This sidesteps needing left/right position bits in the witness entirely (a real simplification versus a positional Merkle tree), at the acceptable cost of the tree only proving *set membership*, not membership *at a specific position* — exactly what "categorical eligibility" needs, nothing more.

**Confirmed struct-visibility rule**: a struct used by another program (e.g. a test file importing the real program, or the future stretch of having the SDK reference it) must be declared `export struct Foo { ... }` in its defining file, or it's rejected with "struct `Foo` is not accessible from this module." Referencing it from the importing file also requires the fully qualified name `program_name.aleo::Foo`.

**Measured proving time**: ~23-25s for `check_eligibility` under light host load (comparable to Pattern A). **Initial implementation rebuilt the full tree via 11 sequential `leo run` calls inside every single `proveEligibility` call**, adding 20-50s of pure overhead on top of the proof itself (observed total: up to 78s). Fixed by caching the tree's levels in `EligibilityParams.treeLevels` at seed time (see `packages/shared/src/types.ts`, `packages/sdk/src/policies/eligibility.ts`) — `proveEligibility` now uses the cached tree directly, only falling back to a live rebuild if no cache is present. This is a real perf lesson, not just a demo nicety: any policy whose SDK-side computation involves multiple `leo run`/`leo execute` round-trips should precompute what it safely can. Separately, **proving time itself varies noticeably (~20s to ~55s for the same operation) depending on host load** on this shared, multi-tenant dev machine — not a code issue, but real enough that the demo script recommends a warm-up run before going on stage rather than trusting a fixed number.

**Resolved — `poseidon-lite` is not used.** The SDK never needs a JS-side Poseidon implementation (see above); drop it from `packages/sdk/package.json` if still listed.
