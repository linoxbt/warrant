import type { EligibilityParams, PolicyMeta, ProveComplianceResult } from "@warrant/shared";
import { extractPublicOutputs, randomFieldLiteral } from "../commitments.js";
import { contractDir } from "../contractsPath.js";
import { LeoRunner } from "../leoRunner.js";

const PROGRAM = "eligibility_policy_v1";
const TREE_SIZE = 8;

export interface MerkleTree {
  root: string;
  levels: string[][]; // levels[0] = hashed leaves, levels[last] = [root]
}

/**
 * Rebuilds the tree by calling the real eligibility_policy_v1.aleo entry
 * points (leaf_hash/pair_hash) via `leo run` — no separate JS hash
 * implementation, so tree-building and circuit verification are guaranteed
 * consistent by construction (see docs/leo-syntax-notes.md).
 */
export async function buildTree(runner: LeoRunner, leaves: string[]): Promise<MerkleTree> {
  if (leaves.length !== TREE_SIZE) {
    throw new Error(`${PROGRAM} tree requires exactly ${TREE_SIZE} leaves, got ${leaves.length}`);
  }
  const dir = contractDir(PROGRAM);

  const leafHashes: string[] = [];
  for (const leaf of leaves) {
    const res = await runner.run(dir, "leaf_hash", [leaf]);
    leafHashes.push(res.outputs[0]);
  }

  const levels: string[][] = [leafHashes];
  let current = leafHashes;
  while (current.length > 1) {
    const next: string[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const res = await runner.run(dir, "pair_hash", [current[i], current[i + 1]]);
      next.push(res.outputs[0]);
    }
    levels.push(next);
    current = next;
  }

  return { root: current[0], levels };
}

export function pathForLeafIndex(tree: MerkleTree, index: number): { s0: string; s1: string; s2: string } {
  const siblingAt = (level: number, idx: number) => {
    const siblingIdx = idx % 2 === 0 ? idx + 1 : idx - 1;
    return tree.levels[level][siblingIdx];
  };
  return {
    s0: siblingAt(0, index),
    s1: siblingAt(1, Math.floor(index / 2)),
    s2: siblingAt(2, Math.floor(index / 4)),
  };
}

export async function proveEligibility(
  runner: LeoRunner,
  policy: PolicyMeta,
  leafValue: string,
  declaredEligible?: boolean,
): Promise<ProveComplianceResult> {
  const params = policy.params as EligibilityParams;
  const dir = contractDir(PROGRAM);

  const leaves = params.approvedSetLabels;
  const tree: MerkleTree = params.treeLevels?.length
    ? { root: params.merkleRoot, levels: params.treeLevels }
    : await buildTree(runner, leaves);
  const index = leaves.indexOf(leafValue);
  const actualEligible = index !== -1;
  const eligible = declaredEligible ?? actualEligible;

  // A non-member has no real path; any path works since it will (with
  // overwhelming probability) recompute to the wrong root, matching a
  // truthful "not eligible" declaration.
  const path = pathForLeafIndex(tree, index !== -1 ? index : 0);
  const salt = randomFieldLiteral();

  const args = [
    leafValue,
    salt,
    `{s0: ${path.s0}, s1: ${path.s1}, s2: ${path.s2}}`,
    tree.root,
    `${eligible}`,
    policy.policyHash,
  ];

  const result = await runner.executeAndProve(dir, "check_eligibility", args);
  const outputs = extractPublicOutputs(result.transaction);

  return {
    proof: result.transaction,
    policyHash: outputs[2],
    declaredOutput: outputs[0],
    inputCommitment: outputs[1],
    provingTimeMs: result.provingTimeMs,
  };
}
