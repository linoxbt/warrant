import type { VerifyResult } from "@warrant/shared";

const API_BASE = process.env.NEXT_PUBLIC_PROVER_SERVICE_URL ?? "http://localhost:4101";

export async function verifyRecord(recordId: string): Promise<VerifyResult> {
  const res = await fetch(`${API_BASE}/api/verify/${encodeURIComponent(recordId)}`);
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return (await res.json()) as VerifyResult;
}
