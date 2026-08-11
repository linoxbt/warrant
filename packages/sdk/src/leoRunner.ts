import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

// Leo's documented local-devnet test key — safe for local, non-broadcast proving only.
const DEFAULT_PRIVATE_KEY = "APrivateKey1zkp8CZNn3yeCseEtxuVPbDCwSyhGW6yZKUYKfgXmcpoGPWH";
const DEFAULT_NETWORK = "testnet";
const DEFAULT_ENDPOINT = "https://api.explorer.provable.com/v1";

export interface LeoExecuteResult {
  /** Parsed transaction JSON printed by `leo execute --print`. */
  transaction: unknown;
  /** Raw stdout, kept in case parsing needs a fallback. */
  raw: string;
  provingTimeMs: number;
}

export interface LeoRunResult {
  raw: string;
  outputs: string[];
}

/**
 * Wraps the `leo` CLI. Every call operates on a specific Leo program
 * directory (one of contracts/<program>/) and never passes --broadcast:
 * proofs are generated locally only, per the hackathon build's scope.
 */
export class LeoRunner {
  private readonly env: NodeJS.ProcessEnv;

  constructor(
    private readonly leoBin: string = "leo",
    options: { privateKey?: string; network?: string; endpoint?: string } = {},
  ) {
    this.env = {
      ...process.env,
      NETWORK: options.network ?? DEFAULT_NETWORK,
      ENDPOINT: options.endpoint ?? DEFAULT_ENDPOINT,
      PRIVATE_KEY: options.privateKey ?? DEFAULT_PRIVATE_KEY,
    };
  }

  async build(programDir: string): Promise<void> {
    await execFileAsync(this.leoBin, ["build"], { cwd: programDir, env: this.env });
  }

  /** Fast, proof-less sanity check of circuit logic. */
  async run(programDir: string, transition: string, args: string[]): Promise<LeoRunResult> {
    const { stdout } = await execFileAsync(this.leoBin, ["run", transition, ...args], {
      cwd: programDir,
      env: this.env,
    });
    return { raw: stdout, outputs: extractOutputs(stdout) };
  }

  /**
   * Real local proof generation. No --broadcast: never touches a network.
   * `leo execute` still makes a couple of read-only calls to the endpoint
   * (consensus version, current global_state_root, embedded in the
   * transaction) even though nothing is submitted — those calls have shown
   * transient failures in testing, so this retries a few times before
   * giving up rather than surfacing a flaky network blip as a proving error.
   */
  async executeAndProve(
    programDir: string,
    transition: string,
    args: string[],
    retries = 3,
  ): Promise<LeoExecuteResult> {
    const startedAt = Date.now();
    let lastError: unknown;

    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const { stdout } = await execFileAsync(
          this.leoBin,
          ["execute", transition, ...args, "--print", "--yes"],
          { cwd: programDir, env: this.env, maxBuffer: 1024 * 1024 * 16 },
        );
        const provingTimeMs = Date.now() - startedAt;
        const transaction = extractTransactionJson(stdout);
        return { transaction, raw: stdout, provingTimeMs };
      } catch (err) {
        lastError = err;
        const message = String((err as { stderr?: string })?.stderr ?? err);
        const isTransientNetworkError = /Failed to fetch|ETIMEDOUT|ECONNRESET|ENOTFOUND/i.test(message);
        if (!isTransientNetworkError || attempt === retries) throw err;
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
    throw lastError;
  }
}

function extractOutputs(stdout: string): string[] {
  const match = stdout.match(/Output.*?\n([\s\S]*?)(\n\n|$)/i);
  if (!match) return [];
  return match[1]
    .split("\n")
    .map((line) => line.trim().replace(/^[••]\s*/, ""))
    .filter(Boolean);
}

function extractTransactionJson(stdout: string): unknown {
  const start = stdout.indexOf("{");
  const end = stdout.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error(`Could not locate transaction JSON in leo execute output:\n${stdout}`);
  }
  const candidate = stdout.slice(start, end + 1);
  return JSON.parse(candidate);
}
