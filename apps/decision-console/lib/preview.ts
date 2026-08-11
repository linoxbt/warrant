import type { EligibilityParams, PolicyMeta, ScoringParams, ThresholdParams } from "@warrant/shared";

// Client-side, non-cryptographic mirrors of each circuit's logic — purely
// for instant UX feedback as the user types, before a real proof exists.
// The real pass/fail, eligibility, or bucket determination always comes
// from the actual circuit execution afterward.

export function previewThreshold(policy: PolicyMeta, applicantValue: number): boolean {
  const p = policy.params as ThresholdParams;
  return applicantValue >= p.minBound && applicantValue <= p.maxBound;
}

export function previewEligibility(policy: PolicyMeta, leafValue: string): boolean {
  const p = policy.params as EligibilityParams;
  return p.approvedSetLabels.includes(leafValue);
}

export function previewScoring(policy: PolicyMeta, factors: [number, number, number, number]): number {
  const p = policy.params as ScoringParams;
  const sum = factors.reduce((acc, f, i) => acc + f * p.weights[i], 0);
  const [b0, b1, b2] = p.bucketBounds;
  if (sum < b0) return 0;
  if (sum < b1) return 1;
  if (sum < b2) return 2;
  return 3;
}
