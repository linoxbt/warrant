import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONTRACTS_ROOT = join(__dirname, "..", "..", "..", "contracts");

export function contractDir(programName: string): string {
  return join(CONTRACTS_ROOT, programName);
}
