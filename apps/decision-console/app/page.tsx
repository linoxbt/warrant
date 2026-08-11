"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import type { PolicyMeta } from "@warrant/shared";
import { listPolicies } from "@/lib/api";
import { PolicyCard } from "@/components/PolicyCard";

export default function RegistryPage() {
  const [policies, setPolicies] = useState<PolicyMeta[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listPolicies()
      .then((res) => setPolicies(res.policies))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-6 py-16">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-12"
      >
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal-500">Decision Console</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white">Policy Registry</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-400">
          Every certified policy below is fully public — the exact rule, its bounds, and its issuer are visible to
          anyone. Only the applicant data you enter to prove compliance stays private.
        </p>
      </motion.header>

      {error && (
        <div className="rounded-xl border border-alert-500/30 bg-alert-500/5 p-4 text-sm text-alert-400">
          Couldn&apos;t reach the prover service ({error}). Is <code className="font-mono">pnpm stack:up</code>{" "}
          running?
        </div>
      )}

      {!policies && !error && (
        <div className="grid gap-5 sm:grid-cols-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-ink-700 bg-ink-900/40" />
          ))}
        </div>
      )}

      {policies && policies.length === 0 && (
        <div className="rounded-xl border border-ink-700 bg-ink-900/40 p-8 text-center text-slate-400">
          No policies certified yet. Run <code className="font-mono text-signal-400">pnpm seed</code> to seed the
          demo registry.
        </div>
      )}

      {policies && policies.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2">
          {policies.map((policy, i) => (
            <PolicyCard key={policy.policyId} policy={policy} index={i} />
          ))}
        </div>
      )}
    </main>
  );
}
