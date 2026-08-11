import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PolicyMeta } from "@warrant/shared";

const __dirname = dirname(fileURLToPath(import.meta.url));
const STORE_DIR = join(__dirname, "..", "..", ".local-store");
const STORE_PATH = join(STORE_DIR, "policies.json");

/**
 * Local JSON mirror standing in for policy_registry.aleo's on-chain mapping.
 * Real on-chain state requires a running devnet; local proving alone doesn't
 * persist finalize/mapping writes, so this is the registry's source of truth
 * for the hackathon build (see plan §3a).
 */
function loadAll(): Record<string, PolicyMeta> {
  if (!existsSync(STORE_PATH)) return {};
  return JSON.parse(readFileSync(STORE_PATH, "utf-8"));
}

function saveAll(policies: Record<string, PolicyMeta>): void {
  mkdirSync(STORE_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(policies, null, 2));
}

export function registerPolicy(policy: PolicyMeta): PolicyMeta {
  const all = loadAll();
  all[policy.policyId] = policy;
  saveAll(all);
  return policy;
}

export function getPolicy(policyId: string): PolicyMeta | undefined {
  return loadAll()[policyId];
}

export function listPolicies(): PolicyMeta[] {
  return Object.values(loadAll());
}
