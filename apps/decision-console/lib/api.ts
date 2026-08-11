import type { ComplianceRecordMeta, PolicyMeta, ProveComplianceResult, VerifyResult } from "@warrant/shared";

const API_BASE = process.env.NEXT_PUBLIC_PROVER_SERVICE_URL ?? "http://localhost:4101";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return (await res.json()) as T;
}

export function listPolicies(): Promise<{ policies: PolicyMeta[] }> {
  return request("/api/policies");
}

export function getPolicy(policyId: string): Promise<{ policy: PolicyMeta }> {
  return request(`/api/policies/${policyId}`);
}

export type PrivateInput =
  | { pattern: "threshold"; applicantValue: number }
  | { pattern: "eligibility"; leafValue: string }
  | { pattern: "scoring"; factors: [number, number, number, number] };

export function proveCompliance(
  policyId: string,
  privateInput: PrivateInput,
  declaredOutput?: boolean | number,
): Promise<{ proof: ProveComplianceResult }> {
  return request("/api/prove", {
    method: "POST",
    body: JSON.stringify({ policyId, privateInput, declaredOutput }),
  });
}

export function publishRecord(
  policyId: string,
  proof: ProveComplianceResult,
): Promise<{ record: ComplianceRecordMeta }> {
  return request("/api/publish", {
    method: "POST",
    body: JSON.stringify({ policyId, proof }),
  });
}

export function verifyRecord(recordId: string): Promise<VerifyResult> {
  return request(`/api/verify/${recordId}`);
}
