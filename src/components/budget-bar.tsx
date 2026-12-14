import { formatMoney } from "@/lib/analytics";
import { budgetStatus } from "@/lib/budget";

/** Spent-vs-budget line with a progress bar; without a budget it only shows the spent amount. */
export function BudgetBar({ spent, budget, spentLabel = "已花", compact = false }: { spent: number; budget: number | null | undefined; spentLabel?: string; compact?: boolean }) {
  const status = budgetStatus(spent, budget);
  if (status.budget == null) return <p className="text-xs text-stone-500">{spentLabel} {formatMoney(spent)}<span className="text-stone-400"> · 未設定預算</span></p>;
  const percent = Math.min(100, Math.round((status.ratio ?? 0) * 100));
  const tone = status.over ? "bg-red-500" : (status.ratio ?? 0) >= 0.8 ? "bg-amber-200" : "bg-moss-600";
  return <div className={compact ? "space-y-1" : "space-y-1.5"}>
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs">
      <span className="text-stone-600">{spentLabel} <strong className="text-ink">{formatMoney(spent)}</strong> / {formatMoney(status.budget)}</span>
      <span className={status.over ? "font-semibold text-red-700" : "text-stone-500"}>{status.over ? `超支 ${formatMoney(-status.remaining!)}` : `剩 ${formatMoney(status.remaining!)}`}</span>
    </div>
    <div className="h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-label={`預算使用 ${Math.round((status.ratio ?? 0) * 100)}%`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${percent}%` }} />
    </div>
  </div>;
}
