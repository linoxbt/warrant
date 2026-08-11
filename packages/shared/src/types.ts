import type { CircuitPattern, PolicyCategoryCode } from "./categories";

/** Mirrors policy_registry.leo's PolicyMeta mapping value. */
export interface PolicyMeta {
  policyId: string;
  policyHash: string;
  category: PolicyCategoryCode;
  version: number;
  issuer: string;
  certified: boolean;
  pattern: CircuitPattern;
  circuitProgram: string;
  title: string;
  description: string;
  /** Pattern-specific public parameters, shape depends on `pattern`. */
  params: ThresholdParams | EligibilityParams | ScoringParams;
}

export interface ThresholdParams {
  minBound: number;
  maxBound: number;
}

export interface EligibilityParams {
  merkleRoot: string;
  approvedSetLabels: string[];
  /**
   * Precomputed tree levels (levels[0] = hashed leaves, levels[last] = [root]),
   * cached once at seed time so proveEligibility doesn't have to rebuild the
   * tree (11 sequential `leo run` calls) on every single proof — that alone
   * added 20-50s of latency on top of the real proof. See eligibility.ts.
   */
  treeLevels: string[][];
}

export interface ScoringParams {
  weights: [number, number, number, number];
  bucketBounds: [number, number, number];
  bucketLabels: [string, string, string, string];
}

/** Mirrors policy_registry.leo's ComplianceRecordMeta mapping value. */
export interface ComplianceRecordMeta {
  recordId: string;
  policyId: string;
  policyHash: string;
  decisionOutput: string;
  inputCommitment: string;
  prover: string;
  timestampBlock: number;
  proof: unknown;
  provingTimeMs: number;
  tampered?: boolean;
}

export type VerifyVerdict = "COMPLIANT" | "NOT_COMPLIANT";

export interface VerifyResult {
  verdict: VerifyVerdict;
  record: ComplianceRecordMeta;
  policy: PolicyMeta;
  publicOutcome: string;
  reasons: string[];
}

export interface ProveComplianceResult {
  proof: unknown;
  policyHash: string;
  declaredOutput: string;
  inputCommitment: string;
  provingTimeMs: number;
}
