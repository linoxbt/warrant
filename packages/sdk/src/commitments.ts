import { randomBytes } from "node:crypto";

// BLS12-377's scalar field is ~253 bits; 248 random bits keeps every salt
// safely below the modulus without needing a reduction step.
export function randomFieldLiteral(): string {
  const bytes = randomBytes(31);
  const value = BigInt("0x" + bytes.toString("hex"));
  return `${value.toString()}field`;
}

export function extractPublicOutputs(transaction: unknown): string[] {
  const tx = transaction as {
    execution?: { transitions?: Array<{ outputs?: Array<{ value: string }> }> };
  };
  const outputs = tx.execution?.transitions?.[0]?.outputs;
  if (!outputs) {
    throw new Error("Could not find transition outputs in transaction JSON");
  }
  return outputs.map((o) => o.value);
}
