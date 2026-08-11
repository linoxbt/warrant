import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { ComplianceRecordMeta } from "@warrant/shared";

const __dirname = dirname(fileURLToPath(import.meta.url));
const STORE_DIR = join(__dirname, "..", ".local-store");
const STORE_PATH = join(STORE_DIR, "records.json");

function loadAll(): Record<string, ComplianceRecordMeta> {
  if (!existsSync(STORE_PATH)) return {};
  return JSON.parse(readFileSync(STORE_PATH, "utf-8"));
}

function saveAll(records: Record<string, ComplianceRecordMeta>): void {
  mkdirSync(STORE_DIR, { recursive: true });
  writeFileSync(STORE_PATH, JSON.stringify(records, null, 2));
}

export function newRecordId(): string {
  return `rec_${randomBytes(8).toString("hex")}`;
}

export function saveRecord(record: ComplianceRecordMeta): ComplianceRecordMeta {
  const all = loadAll();
  all[record.recordId] = record;
  saveAll(all);
  return record;
}

export function getRecord(recordId: string): ComplianceRecordMeta | undefined {
  return loadAll()[recordId];
}

export function listRecords(): ComplianceRecordMeta[] {
  return Object.values(loadAll());
}
