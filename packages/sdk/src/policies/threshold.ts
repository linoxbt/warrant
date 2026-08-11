import type { PolicyMeta, ProveComplianceResult, ThresholdParams } from "@warrant/shared";
import { extractPublicOutputs, randomFieldLiteral } from "../commitments.js";
import { contractDir } from "../contractsPath.js";
import { LeoRunner } from "../leoRunner.js";

const PROGRAM = "threshold_policy_v1";

export async function proveThreshold(
  runner: LeoRunner,
  policy: PolicyMeta,
  applicantValue: number,
  declaredPass?: boolean,
): Promise<ProveComplianceResult> {
  const params = policy.params as ThresholdParams;
  const actualPass = applicantValue >= params.minBound && applicantValue <= params.maxBound;
  const pass = declaredPass ?? actualPass;
  const salt = randomFieldLiteral();

  const args = [
    `${applicantValue}u64`,
    salt,
    `${params.minBound}u64`,
    `${params.maxBound}u64`,
    `${pass}`,
    policy.policyHash,
  ];

  const dir = contractDir(PROGRAM);
  const result = await runner.executeAndProve(dir, "check_threshold", args);
  const outputs = extractPublicOutputs(result.transaction);

  return {
    proof: result.transaction,
    policyHash: outputs[2],
    declaredOutput: outputs[0],
    inputCommitment: outputs[1],
    provingTimeMs: result.provingTimeMs,
  };
}

export function previewThreshold(policy: PolicyMeta, applicantValue: number): boolean {
  const params = policy.params as ThresholdParams;
  return applicantValue >= params.minBound && applicantValue <= params.maxBound;
}
