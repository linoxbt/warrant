"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import type { PolicyMeta } from "@warrant/shared";
import { CategoryBadge } from "./CategoryBadge";

const PATTERN_LABEL: Record<PolicyMeta["pattern"], string> = {
  threshold: "Threshold / Range Check",
  eligibility: "Categorical Eligibility",
  scoring: "Bounded Weighted Score",
};

export function PolicyCard({ policy, index }: { policy: PolicyMeta; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4, ease: "easeOut" }}
    >
      <Link
        href={`/policies/${policy.policyId}/prove`}
        className="group block rounded-2xl border border-ink-700 bg-ink-900/60 p-6 backdrop-blur-sm transition-all hover:border-signal-500/40 hover:shadow-glow"
      >
        <div className="flex items-start justify-between gap-3">
          <CategoryBadge category={policy.category} />
          {policy.certified && (
            <span className="flex items-center gap-1 text-xs font-medium text-signal-400">
              <svg viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5">
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                  clipRule="evenodd"
                />
              </svg>
              Certified
            </span>
          )}
        </div>

        <h3 className="mt-4 text-lg font-semibold tracking-tight text-white">{policy.title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-700/90 text-slate-400">{policy.description}</p>

        <div className="mt-5 flex items-center justify-between border-t border-ink-700/60 pt-4">
          <span className="font-mono text-xs text-slate-500">{PATTERN_LABEL[policy.pattern]}</span>
          <span className="font-mono text-xs text-slate-600">v{policy.version}</span>
        </div>
      </Link>
    </motion.div>
  );
}
