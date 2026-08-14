"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import type { ScoringParams, VerifyResult } from "@warrant/shared";
import { verifyRecord } from "@/lib/api";
import { CategoryBadge } from "@/components/CategoryBadge";

type Stage = "loading" | "done" | "error";

export default function VerdictPage() {
  const params = useParams<{ recordId: string }>();
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    verifyRecord(params.recordId)
      .then((res) => {
        setResult(res);
        setStage("done");
      })
      .catch((err) => {
        setErrorMsg(err.message);
        setStage("error");
      });
  }, [params.recordId]);

  if (stage === "loading") {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16">
        <div className="h-72 animate-pulse rounded-2xl border border-ink-700 bg-ink-900/40" />
      </main>
    );
  }

  if (stage === "error" || !result) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16">
        <Link href="/verify" className="text-sm text-slate-500 hover:text-signal-400">
          ← Lookup
        </Link>
        <div className="mt-6 rounded-xl border border-alert-500/30 bg-alert-500/5 p-6 text-alert-400">
          {errorMsg ?? "Record not found."}
        </div>
      </main>
    );
  }

  const compliant = result.verdict === "COMPLIANT";

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <Link href="/verify" className="text-sm text-slate-500 hover:text-signal-400">
        ← Lookup another record
      </Link>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className={`mt-6 rounded-3xl border-2 p-8 text-center ${
          compliant ? "border-signal-500/40 bg-signal-500/5" : "border-alert-500/40 bg-alert-500/5"
        }`}
      >
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-slate-500">Verdict</p>
        <p
          className={`mt-3 text-5xl font-bold tracking-tight ${compliant ? "text-signal-400" : "text-alert-400"}`}
        >
          {compliant ? "COMPLIANT" : "NOT COMPLIANT"}
        </p>
        <p className="mt-3 text-sm text-slate-400">
          Public outcome: <span className="font-mono text-slate-200">{result.publicOutcome}</span>
        </p>
      </motion.div>

      {!compliant && result.reasons.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-6 rounded-2xl border border-alert-500/20 bg-ink-900/60 p-6"
        >
          <p className="font-mono text-xs uppercase tracking-widest text-alert-400">Why verification failed</p>
          <ul className="mt-3 space-y-2">
            {result.reasons.map((reason, i) => (
              <li key={i} className="flex gap-2 text-sm leading-relaxed text-slate-300">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-alert-500" />
                {reason}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">
            This isn&apos;t a UI check — the proof itself doesn&apos;t match what this policy requires. A fabricated
            record can claim any policy_hash it wants; it cannot fake the proof.
          </p>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="mt-6 rounded-2xl border border-ink-700 bg-ink-900/60 p-6"
      >
        <div className="flex items-center gap-3">
          <CategoryBadge category={result.policy.category} />
          <span className="text-sm font-medium text-white">{result.policy.title}</span>
        </div>
        <p className="mt-2 text-xs text-slate-500">{result.policy.description}</p>
        {result.policy.pattern === "scoring" && (
          <p className="mt-2 font-mono text-xs text-slate-500">
            Bucket: {(result.policy.params as ScoringParams).bucketLabels?.[Number(result.publicOutcome)] ?? "—"}
          </p>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="mt-6 rounded-2xl border border-ink-700 bg-ink-900/30 p-6"
      >
        <div className="flex items-center gap-2 text-signal-400">
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
            <path
              fillRule="evenodd"
              d="M10 1a4.5 4.5 0 00-4.5 4.5V9H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-.5V5.5A4.5 4.5 0 0010 1zm3 8V5.5a3 3 0 10-6 0V9h6z"
              clipRule="evenodd"
            />
          </svg>
          <p className="text-sm font-semibold">No private applicant data was ever transmitted here</p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <p className="mb-1 font-medium text-slate-400">Visible to this portal</p>
            <ul className="space-y-1 font-mono text-slate-300">
              <li>policy_hash</li>
              <li>declared_output</li>
              <li>input_commitment</li>
              <li>timestamp_block</li>
              <li>the SNARK proof itself</li>
            </ul>
          </div>
          <div>
            <p className="mb-1 font-medium text-slate-400">Never present</p>
            <ul className="space-y-1 font-mono text-slate-600">
              <li>applicant income / category / factors</li>
              <li>applicant identity</li>
              <li>any raw private input</li>
            </ul>
          </div>
        </div>
        <details className="mt-4 text-xs text-slate-500">
          <summary className="cursor-pointer select-none text-slate-400 hover:text-slate-300">
            record_id · {result.record.recordId}
          </summary>
          <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-ink-950 p-3 font-mono text-[11px] text-slate-500">
            {JSON.stringify(
              {
                policyId: result.record.policyId,
                policyHash: result.record.policyHash,
                decisionOutput: result.record.decisionOutput,
                inputCommitment: result.record.inputCommitment,
                timestampBlock: result.record.timestampBlock,
              },
              null,
              2,
            )}
          </pre>
        </details>
      </motion.div>
    </main>
  );
}
