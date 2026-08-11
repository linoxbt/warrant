export const POLICY_CATEGORY = {
  LENDING: 0,
  HIRING: 1,
  KYC: 2,
  OTHER: 3,
} as const;

export type PolicyCategoryCode = (typeof POLICY_CATEGORY)[keyof typeof POLICY_CATEGORY];

export const POLICY_CATEGORY_LABEL: Record<PolicyCategoryCode, string> = {
  [POLICY_CATEGORY.LENDING]: "Lending",
  [POLICY_CATEGORY.HIRING]: "Hiring",
  [POLICY_CATEGORY.KYC]: "KYC",
  [POLICY_CATEGORY.OTHER]: "Other",
};

export const CIRCUIT_PATTERN = {
  THRESHOLD: "threshold",
  ELIGIBILITY: "eligibility",
  SCORING: "scoring",
} as const;

export type CircuitPattern = (typeof CIRCUIT_PATTERN)[keyof typeof CIRCUIT_PATTERN];

export const CIRCUIT_PROGRAM: Record<CircuitPattern, string> = {
  [CIRCUIT_PATTERN.THRESHOLD]: "threshold_policy_v1.aleo",
  [CIRCUIT_PATTERN.ELIGIBILITY]: "eligibility_policy_v1.aleo",
  [CIRCUIT_PATTERN.SCORING]: "scoring_policy_v1.aleo",
};
