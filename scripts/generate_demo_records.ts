import { getPolicy } from "../packages/sdk/src/policies/registry.js";
import { proveCompliance, publishRecord } from "../packages/sdk/src/index.js";
import { saveRecord } from "../packages/sdk/src/records.js";
import type { ComplianceRecordMeta } from "@warrant/shared";

const LOAN_POLICY_ID = "loan-underwriting-v1";

async function main() {
  const loanPolicy = getPolicy(LOAN_POLICY_ID);
  if (!loanPolicy) {
    throw new Error("Run scripts/seed_demo_policy.ts first — loan-underwriting-v1 is not registered.");
  }

  console.log("Generating APPROVE fixture (income 65000, within band)...");
  const approveProof = await proveCompliance(LOAN_POLICY_ID, { pattern: "threshold", applicantValue: 65000 });
  const approveRecord = publishRecord(LOAN_POLICY_ID, approveProof);
  console.log(`  -> ${approveRecord.recordId} (${approveRecord.decisionOutput})`);

  // The DENY case (income 18000, below the band) is intentionally NOT
  // pre-baked — it's generated live in the decision console during the demo,
  // using the DEMO_LIVE_DENY_INCOME preset from @warrant/shared as the
  // one-click pre-fill value, so the presenter never has to remember a number.

  console.log("Generating TAMPERED fixture (real scoring_policy_v1 proof relabeled as loan-underwriting-v1)...");
  const riskPolicy = getPolicy("risk-tier-v1");
  if (!riskPolicy) {
    throw new Error("Run scripts/seed_demo_policy.ts first — risk-tier-v1 is not registered.");
  }
  const scoringProof = await proveCompliance("risk-tier-v1", { pattern: "scoring", factors: [2, 2, 2, 2] });

  const tamperedRecord: ComplianceRecordMeta = {
    recordId: "rec_demo_tampered",
    policyId: LOAN_POLICY_ID,
    policyHash: loanPolicy.policyHash, // claims the correct policy_hash
    decisionOutput: "false",
    inputCommitment: scoringProof.inputCommitment,
    prover: "aleo1rhgdu77hgyqd3xjj8ucu3jj9r2krwz6mnzyd80gncr5fxcwlh5rsvzp9px",
    timestampBlock: Math.floor(Date.now() / 1000),
    proof: scoringProof.proof, // ...but the proof actually came from a different circuit
    provingTimeMs: scoringProof.provingTimeMs,
    tampered: true,
  };
  saveRecord(tamperedRecord);
  console.log(`  -> ${tamperedRecord.recordId} (fixed id, always fails verify())`);

  console.log("\nFixtures ready:");
  console.log(`  approve: ${approveRecord.recordId}`);
  console.log(`  tampered: ${tamperedRecord.recordId}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
