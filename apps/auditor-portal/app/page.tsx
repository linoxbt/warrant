"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { DEMO_TAMPERED_RECORD_ID } from "@warrant/shared";

export default function LookupPage() {
  const [recordId, setRecordId] = useState("");
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (recordId.trim()) router.push(`/records/${encodeURIComponent(recordId.trim())}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-16">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal-500">Auditor Portal</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white">Verify a Compliance Record</h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-400">
          Paste a record ID to check whether it complied with its certified policy — cryptographically verified,
          with no applicant data ever transmitted to this portal.
        </p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        onSubmit={handleSubmit}
        className="mt-10 flex gap-3"
      >
        <input
          value={recordId}
          onChange={(e) => setRecordId(e.target.value)}
          placeholder="rec_..."
          className="flex-1 rounded-xl border border-ink-700 bg-ink-900/60 px-4 py-3 font-mono text-white outline-none placeholder:text-slate-600 focus:border-signal-500/60"
        />
        <button
          type="submit"
          className="rounded-xl bg-signal-500 px-6 py-3 text-sm font-semibold text-ink-950 transition-transform hover:scale-[1.02] hover:bg-signal-400 active:scale-[0.98]"
        >
          Verify
        </button>
      </motion.form>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="mt-6 flex items-center gap-2 text-xs text-slate-500"
      >
        <span>Want to see verification fail on purpose?</span>
        <a href={`/records/${DEMO_TAMPERED_RECORD_ID}`} className="text-alert-400 hover:underline">
          Load a tampered record →
        </a>
      </motion.div>
    </main>
  );
}
