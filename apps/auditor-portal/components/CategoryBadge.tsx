import { POLICY_CATEGORY_LABEL, type PolicyCategoryCode } from "@warrant/shared";
import { cn } from "@/lib/cn";

const COLORS: Record<PolicyCategoryCode, string> = {
  0: "bg-signal-500/10 text-signal-400 border-signal-500/30",
  1: "bg-sky-500/10 text-sky-400 border-sky-500/30",
  2: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  3: "bg-slate-500/10 text-slate-300 border-slate-500/30",
};

export function CategoryBadge({ category }: { category: PolicyCategoryCode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide",
        COLORS[category],
      )}
    >
      {POLICY_CATEGORY_LABEL[category]}
    </span>
  );
}
