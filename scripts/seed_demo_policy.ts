import { LeoRunner } from "../packages/sdk/src/leoRunner.js";
import { buildTree } from "../packages/sdk/src/policies/eligibility.js";
import { registerPolicy } from "../packages/sdk/src/policies/registry.js";
import type { PolicyMeta } from "@warrant/shared";

const ISSUER = "aleo1rhgdu77hgyqd3xjj8ucu3jj9r2krwz6mnzyd80gncr5fxcwlh5rsvzp9px";

// policyHash below is a stable per-policy identifier, not a real hash of the
// compiled program.json/bytecode — computing genuine build-artifact hashes
// is out of scope for this build. What actually matters for the demo's
// integrity guarantee is enforced in the circuits and verify(): the proof's
// program/function identity is checked against the registry, not this value.

async function main() {
  const runner = new LeoRunner();

  const loanUnderwriting: PolicyMeta = {
    policyId: "loan-underwriting-v1",
    policyHash: "8241009517522819813field",
    category: 0,
    version: 1,
    issuer: ISSUER,
    certified: true,
    pattern: "threshold",
    circuitProgram: "threshold_policy_v1.aleo",
    title: "Loan Underwriting v1",
    description: "Applicant income must fall within the approved band ($30,000–$120,000) to pass automated underwriting.",
    params: { minBound: 30000, maxBound: 120000 },
  };
  registerPolicy(loanUnderwriting);
  console.log(`Registered: ${loanUnderwriting.title}`);

  // 8-entry approved jurisdiction list (arbitrary field-encoded codes).
  const jurisdictionLeaves = [
    "1001field", "1002field", "1003field", "1004field",
    "1005field", "1006field", "1007field", "1008field",
  ];
  console.log("Building jurisdiction Merkle tree via real circuit hash logic...");
  const tree = await buildTree(runner, jurisdictionLeaves);

  const jurisdictionEligibility: PolicyMeta = {
    policyId: "approved-jurisdiction-v1",
    policyHash: "3390182774615500221field",
    category: 2,
    version: 1,
    issuer: ISSUER,
    certified: true,
    pattern: "eligibility",
    circuitProgram: "eligibility_policy_v1.aleo",
    title: "Approved Jurisdiction v1",
    description: "Applicant's registered jurisdiction must be on the certified approved list.",
    params: { merkleRoot: tree.root, approvedSetLabels: jurisdictionLeaves, treeLevels: tree.levels },
  };
  registerPolicy(jurisdictionEligibility);
  console.log(`Registered: ${jurisdictionEligibility.title} (root: ${tree.root})`);

  const riskTier: PolicyMeta = {
    policyId: "risk-tier-v1",
    policyHash: "6501987234410093887field",
    category: 0,
    version: 1,
    issuer: ISSUER,
    certified: true,
    pattern: "scoring",
    circuitProgram: "scoring_policy_v1.aleo",
    title: "Risk Tier v1",
    description: "Four weighted underwriting factors combine into a certified risk tier bucket.",
    params: {
      weights: [2, 3, 1, 4],
      bucketBounds: [50, 100, 200],
      bucketLabels: ["Low", "Medium", "High", "Severe"],
    },
  };
  registerPolicy(riskTier);
  console.log(`Registered: ${riskTier.title}`);

  console.log("\nSeed complete. Registry contains 3 certified policies (one per circuit pattern).");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
