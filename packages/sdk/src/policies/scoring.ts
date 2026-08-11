import type { ProveComplianceResult, PolicyMeta, ScoringParams } from "@warrant/shared";
import { extractPublicOutputs, randomFieldLiteral } from "../commitments.js";
import { contractDir } from "../contractsPath.js";
import { LeoRunner } from "../leoRunner.js";

const PROGRAM = "scoring_policy_v1";

export function computeBucket(params: ScoringParams, factors: [number, number, number, number]): number {
  const sum = factors.reduce((acc, f, i) => acc + f * params.weights[i], 0);
  const [b0, b1, b2] = params.bucketBounds;
  if (sum < b0) return 0;
  if (sum < b1) return 1;
  if (sum < b2) return 2;
  return 3;
}

export async function proveScoring(
  runner: LeoRunner,
  policy: PolicyMeta,
  factors: [number, number, number, number],
  declaredBucket?: number,
): Promise<ProveComplianceResult> {
  const params = policy.params as ScoringParams;
  const actualBucket = computeBucket(params, factors);
  const bucket = declaredBucket ?? actualBucket;
  const salt = randomFieldLiteral();

  const args = [
    `{f0: ${factors[0]}u32, f1: ${factors[1]}u32, f2: ${factors[2]}u32, f3: ${factors[3]}u32}`,
    salt,
    `{w0: ${params.weights[0]}u32, w1: ${params.weights[1]}u32, w2: ${params.weights[2]}u32, w3: ${params.weights[3]}u32}`,
    `{b0: ${params.bucketBounds[0]}u64, b1: ${params.bucketBounds[1]}u64, b2: ${params.bucketBounds[2]}u64}`,
    `${bucket}u8`,
    policy.policyHash,
  ];

  const dir = contractDir(PROGRAM);
  const result = await runner.executeAndProve(dir, "check_score", args);
  const outputs = extractPublicOutputs(result.transaction);

  return {
    proof: result.transaction,
    policyHash: outputs[2],
    declaredOutput: outputs[0],
    inputCommitment: outputs[1],
    provingTimeMs: result.provingTimeMs,
  };
}
