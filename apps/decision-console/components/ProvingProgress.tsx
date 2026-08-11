"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

// ~21-23s measured for real local proofs across all three circuit patterns
// (see docs/leo-syntax-notes.md) — the bar is calibrated to that, not a
// generic spinner, so it reads as a real cryptographic operation in progress.
const EXPECTED_MS = 22000;

export function ProvingProgress() {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const id = setInterval(() => setElapsedMs(Date.now() - startedAt), 80);
    return () => clearInterval(id);
  }, []);

  const pct = Math.min(96, (elapsedMs / EXPECTED_MS) * 100);

  return (
    <div className="rounded-2xl border border-ink-700 bg-ink-900/60 p-6">
      <div className="flex items-center justify-between">
        <span className="font-mono text-sm text-signal-400">Generating real local proof…</span>
        <span className="font-mono text-sm text-slate-500">{(elapsedMs / 1000).toFixed(1)}s</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-ink-800">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-signal-600 to-signal-400"
          animate={{ width: `${pct}%` }}
          transition={{ ease: "easeOut", duration: 0.2 }}
        />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        Running the actual Leo circuit locally via the <code className="font-mono">leo</code> CLI — not simulated.
        Proving time depends on the circuit; expect roughly 20–25 seconds.
      </p>
    </div>
  );
}
