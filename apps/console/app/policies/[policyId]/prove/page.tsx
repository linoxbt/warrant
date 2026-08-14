"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { ComplianceRecordMeta, EligibilityParams, PolicyMeta, ProveComplianceResult, ScoringParams, ThresholdParams } from "@warrant/shared";
import { DEMO_LIVE_APPROVE_INCOME, DEMO_LIVE_DENY_INCOME, DEMO_LOAN_POLICY_ID } from "@warrant/shared";
import { getPolicy, proveCompliance, publishRecord, type PrivateInput } from "@/lib/api";
import { previewEligibility, previewScoring, previewThreshold } from "@/lib/preview";
import { PrivacyLock } from "@/components/PrivacyLock";
import { ProvingProgress } from "@/components/ProvingProgress";
import { CategoryBadge } from "@/components/CategoryBadge";

type Stage = "loading" | "form" | "proving" | "proved" | "publishing" | "published" | "error";

export default function ProvePage() {
  const params = useParams<{ policyId: string }>();
  const policyId = params.policyId;

  const [policy, setPolicy] = useState<PolicyMeta | null>(null);
  const [stage, setStage] = useState<Stage>("loading");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [applicantValue, setApplicantValue] = useState(DEMO_LIVE_DENY_INCOME);
  const [leafValue, setLeafValue] = useState("");
  const [factors, setFactors] = useState<[number, number, number, number]>([2, 2, 2, 2]);

  const [proof, setProof] = useState<ProveComplianceResult | null>(null);
  const [record, setRecord] = useState<ComplianceRecordMeta | null>(null);

  useEffect(() => {
    getPolicy(policyId)
      .then((res) => {
        setPolicy(res.policy);
        if (res.policy.pattern === "eligibility") {
          const p = res.policy.params as EligibilityParams;
          setLeafValue(p.approvedSetLabels[0] ?? "");
        }
        setStage("form");
      })
      .catch((err) => {
        setErrorMsg(err.message);
        setStage("error");
      });
  }, [policyId]);

  const livePreview = useMemo(() => {
    if (!policy) return null;
    if (policy.pattern === "threshold") return previewThreshold(policy, applicantValue);
    if (policy.pattern === "eligibility") return previewEligibility(policy, leafValue);
    if (policy.pattern === "scoring") return previewScoring(policy, factors);
    return null;
  }, [policy, applicantValue, leafValue, factors]);

  async function handleProve() {
    if (!policy) return;
    setStage("proving");
    setErrorMsg(null);
    try {
      let privateInput: PrivateInput;
      if (policy.pattern === "threshold") privateInput = { pattern: "threshold", applicantValue };
      else if (policy.pattern === "eligibility") privateInput = { pattern: "eligibility", leafValue };
      else privateInput = { pattern: "scoring", factors };

      const res = await proveCompliance(policy.policyId, privateInput);
      setProof(res.proof);
      setStage("proved");
    } catch (err) {
      setErrorMsg((err as Error).message);
      setStage("error");
    }
  }

  async function handlePublish() {
    if (!policy || !proof) return;
    setStage("publishing");
    try {
      const res = await publishRecord(policy.policyId, proof);
      setRecord(res.record);
      setStage("published");
    } catch (err) {
      setErrorMsg((err as Error).message);
      setStage("error");
    }
  }

  function reset() {
    setProof(null);
    setRecord(null);
    setStage("form");
  }

  if (stage === "loading") {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16">
        <div className="h-64 animate-pulse rounded-2xl border border-ink-700 bg-ink-900/40" />
      </main>
    );
  }

  if (stage === "error" && !policy) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-16">
        <div className="rounded-xl border border-alert-500/30 bg-alert-500/5 p-6 text-alert-400">{errorMsg}</div>
        <Link href="/" className="mt-4 inline-block text-sm text-signal-400 hover:underline">
          ← Back to registry
        </Link>
      </main>
    );
  }

  if (!policy) return null;

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <Link href="/" className="text-sm text-slate-500 hover:text-signal-400">
        ← Registry
      </Link>

      <div className="mt-4 flex items-center gap-3">
        <CategoryBadge category={policy.category} />
        <span className="font-mono text-xs text-slate-600">v{policy.version}</span>
      </div>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-white">{policy.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">{policy.description}</p>

      <div className="mt-8 rounded-2xl border border-ink-700 bg-ink-900/60 p-6">
        <div className="mb-4 flex items-center justify-between">
          <PrivacyLock />
        </div>

        {policy.pattern === "threshold" && (
          <ThresholdForm
            policy={policy}
            value={applicantValue}
            onChange={setApplicantValue}
            preview={livePreview as boolean}
            disabled={stage !== "form"}
          />
        )}
        {policy.pattern === "eligibility" && (
          <EligibilityForm
            policy={policy}
            value={leafValue}
            onChange={setLeafValue}
            preview={livePreview as boolean}
            disabled={stage !== "form"}
          />
        )}
        {policy.pattern === "scoring" && (
          <ScoringForm
            policy={policy}
            values={factors}
            onChange={setFactors}
            preview={livePreview as number}
            disabled={stage !== "form"}
          />
        )}

        {stage === "form" && (
          <div className="mt-6 flex items-center gap-3">
            <button
              onClick={handleProve}
              className="rounded-xl bg-signal-500 px-5 py-2.5 text-sm font-semibold text-ink-950 transition-transform hover:scale-[1.02] hover:bg-signal-400 active:scale-[0.98]"
            >
              Generate Decision + Proof
            </button>
            {policy.policyId === DEMO_LOAN_POLICY_ID && (
              <div className="flex gap-2">
                <button
                  onClick={() => setApplicantValue(DEMO_LIVE_DENY_INCOME)}
                  className="rounded-lg border border-ink-700 px-3 py-2 text-xs text-slate-400 hover:border-alert-500/40 hover:text-alert-400"
                >
                  Load deny case
                </button>
                <button
                  onClick={() => setApplicantValue(DEMO_LIVE_APPROVE_INCOME)}
                  className="rounded-lg border border-ink-700 px-3 py-2 text-xs text-slate-400 hover:border-signal-500/40 hover:text-signal-400"
                >
                  Load approve case
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {stage === "proving" && (
          <motion.div
            key="proving"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-6"
          >
            <ProvingProgress />
          </motion.div>
        )}

        {(stage === "proved" || stage === "publishing" || stage === "published") && proof && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 space-y-4"
          >
            <DecisionResult policy={policy} proof={proof} />

            <div className="rounded-2xl border border-ink-700 bg-ink-900/60 p-6">
              <p className="mb-3 font-mono text-xs text-slate-500">
                proving time: {(proof.provingTimeMs / 1000).toFixed(1)}s · a real local proof was generated by the
                Leo CLI
              </p>
              {stage === "proved" && (
                <button
                  onClick={handlePublish}
                  className="rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-ink-950 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                >
                  Publish compliance record
                </button>
              )}
              {stage === "publishing" && <p className="text-sm text-slate-400">Publishing…</p>}
              {stage === "published" && record && (
                <div>
                  <p className="text-sm text-slate-400">Compliance record published.</p>
                  <div className="mt-2 flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-950 px-3 py-2">
                    <code className="flex-1 truncate font-mono text-sm text-signal-400">{record.recordId}</code>
                    <button
                      onClick={() => navigator.clipboard.writeText(record.recordId)}
                      className="shrink-0 text-xs text-slate-500 hover:text-white"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    Hand this ID to the auditor portal to verify — no private data required.
                  </p>
                  <button onClick={reset} className="mt-4 text-xs text-slate-500 hover:text-signal-400">
                    Start a new decision →
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {stage === "error" && errorMsg && (
          <motion.div
            key="error"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-6 rounded-xl border border-alert-500/30 bg-alert-500/5 p-4 text-sm text-alert-400"
          >
            {errorMsg}
            <button onClick={reset} className="ml-3 underline">
              Try again
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}

function ThresholdForm({
  policy,
  value,
  onChange,
  preview,
  disabled,
}: {
  policy: PolicyMeta;
  value: number;
  onChange: (v: number) => void;
  preview: boolean;
  disabled: boolean;
}) {
  const p = policy.params as ThresholdParams;
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300">Applicant income (private)</label>
      <p className="mt-1 text-xs text-slate-500">
        Certified band: ${p.minBound.toLocaleString()} – ${p.maxBound.toLocaleString()}
      </p>
      <input
        type="number"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-3 font-mono text-lg text-white outline-none focus:border-signal-500/60 disabled:opacity-50"
      />
      <PreviewBadge pass={preview} />
    </div>
  );
}

function EligibilityForm({
  policy,
  value,
  onChange,
  preview,
  disabled,
}: {
  policy: PolicyMeta;
  value: string;
  onChange: (v: string) => void;
  preview: boolean;
  disabled: boolean;
}) {
  const p = policy.params as EligibilityParams;
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300">Applicant jurisdiction code (private)</label>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-3 w-full rounded-xl border border-ink-700 bg-ink-950 px-4 py-3 font-mono text-lg text-white outline-none focus:border-signal-500/60 disabled:opacity-50"
      >
        {p.approvedSetLabels.map((label) => (
          <option key={label} value={label}>
            {label}
          </option>
        ))}
        <option value="9999field">9999field (not on the approved list)</option>
      </select>
      <PreviewBadge pass={preview} passLabel="On approved list" failLabel="Not on approved list" />
    </div>
  );
}

function ScoringForm({
  policy,
  values,
  onChange,
  preview,
  disabled,
}: {
  policy: PolicyMeta;
  values: [number, number, number, number];
  onChange: (v: [number, number, number, number]) => void;
  preview: number;
  disabled: boolean;
}) {
  const p = policy.params as ScoringParams;
  return (
    <div>
      <label className="block text-sm font-medium text-slate-300">Underwriting factors (private)</label>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {values.map((v, i) => (
          <input
            key={i}
            type="number"
            value={v}
            disabled={disabled}
            onChange={(e) => {
              const next = [...values] as [number, number, number, number];
              next[i] = Number(e.target.value);
              onChange(next);
            }}
            className="rounded-xl border border-ink-700 bg-ink-950 px-3 py-2.5 text-center font-mono text-white outline-none focus:border-signal-500/60 disabled:opacity-50"
          />
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-950/60 px-3 py-2">
        <span className="text-xs text-slate-500">Preview bucket:</span>
        <span className="font-mono text-sm text-signal-400">{p.bucketLabels[preview]}</span>
      </div>
    </div>
  );
}

function PreviewBadge({
  pass,
  passLabel = "Passes",
  failLabel = "Fails",
}: {
  pass: boolean;
  passLabel?: string;
  failLabel?: string;
}) {
  return (
    <div className="mt-3 flex items-center gap-2">
      <span className={`h-2 w-2 rounded-full ${pass ? "bg-signal-400" : "bg-alert-500"}`} />
      <span className={`font-mono text-xs ${pass ? "text-signal-400" : "text-alert-400"}`}>
        {pass ? passLabel : failLabel} · live preview, not yet proven
      </span>
    </div>
  );
}

function DecisionResult({ policy, proof }: { policy: PolicyMeta; proof: ProveComplianceResult }) {
  const isBoolPattern = policy.pattern === "threshold" || policy.pattern === "eligibility";
  const outcomeIsPositive = isBoolPattern ? proof.declaredOutput === "true" : true;
  const label = isBoolPattern
    ? proof.declaredOutput === "true"
      ? policy.pattern === "threshold"
        ? "APPROVED"
        : "ELIGIBLE"
      : policy.pattern === "threshold"
        ? "DENIED"
        : "NOT ELIGIBLE"
    : `Bucket ${proof.declaredOutput}: ${(policy.params as ScoringParams).bucketLabels[Number(proof.declaredOutput)]}`;

  return (
    <div
      className={`rounded-2xl border p-6 ${
        outcomeIsPositive ? "border-signal-500/30 bg-signal-500/5" : "border-alert-500/30 bg-alert-500/5"
      }`}
    >
      <p className="font-mono text-xs uppercase tracking-widest text-slate-500">Decision</p>
      <p
        className={`mt-2 text-3xl font-bold tracking-tight ${outcomeIsPositive ? "text-signal-400" : "text-alert-400"}`}
      >
        {label}
      </p>
      <p className="mt-2 text-xs text-slate-500">
        Proven against policy_hash <code className="font-mono">{proof.policyHash}</code>
      </p>
    </div>
  );
}
