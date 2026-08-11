import type { ComplianceRecordMeta, ProveComplianceResult } from "@warrant/shared";
import { LeoRunner } from "./leoRunner.js";
import { proveEligibility } from "./policies/eligibility.js";
import { getPolicy, listPolicies, registerPolicy } from "./policies/registry.js";
import { proveScoring } from "./policies/scoring.js";
import { previewThreshold, proveThreshold } from "./policies/threshold.js";
import { getRecord, listRecords, newRecordId, saveRecord } from "./records.js";
import { verify } from "./verify.js";

export { getPolicy, listPolicies, registerPolicy } from "./policies/registry.js";
export { getRecord, listRecords, newRecordId, saveRecord } from "./records.js";
export { LeoRunner } from "./leoRunner.js";
export { verify } from "./verify.js";
export { previewThreshold } from "./policies/threshold.js";
export * from "@warrant/shared";

const runner = new LeoRunner();

export type PrivateInput =
  | { pattern: "threshold"; applicantValue: number }
  | { pattern: "eligibility"; leafValue: string }
  | { pattern: "scoring"; factors: [number, number, number, number] };

/**
 * Runs the circuit matching `policyId` locally with the given private input
 * and returns a real local proof — the private input never leaves this
 * process (see apps/prover-service, which is the only thing that ever
 * touches it, on localhost only).
 */
export async function proveCompliance(
  policyId: string,
  privateInput: PrivateInput,
  declaredOutput?: boolean | number,
): Promise<ProveComplianceResult> {
  const policy = getPolicy(policyId);
  if (!policy) {
    throw new Error(`Unknown or uncertified policy: ${policyId}`);
  }

  switch (privateInput.pattern) {
    case "threshold":
      return proveThreshold(runner, policy, privateInput.applicantValue, declaredOutput as boolean | undefined);
    case "eligibility":
      return proveEligibility(runner, policy, privateInput.leafValue, declaredOutput as boolean | undefined);
    case "scoring":
      return proveScoring(runner, policy, privateInput.factors, declaredOutput as number | undefined);
  }
}

export function publishRecord(
  policyId: string,
  proof: ProveComplianceResult,
  prover = "aleo1rhgdu77hgyqd3xjj8ucu3jj9r2krwz6mnzyd80gncr5fxcwlh5rsvzp9px",
): ComplianceRecordMeta {
  const record: ComplianceRecordMeta = {
    recordId: newRecordId(),
    policyId,
    policyHash: proof.policyHash,
    decisionOutput: proof.declaredOutput,
    inputCommitment: proof.inputCommitment,
    prover,
    timestampBlock: Math.floor(Date.now() / 1000),
    proof: proof.proof,
    provingTimeMs: proof.provingTimeMs,
  };
  return saveRecord(record);
}
