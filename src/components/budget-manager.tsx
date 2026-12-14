"use client";

import { useCallback, useEffect, useState } from "react";
import { Hash, LoaderCircle, PiggyBank, Save } from "lucide-react";
import { getBudgetSpending, listCategories, listTags, setCategoryBudget, setTagBudget } from "@/lib/data";
import { currentMonth, formatMonthZh, parseBudgetInput } from "@/lib/budget";
import { formatMoney } from "@/lib/analytics";
import type { BudgetSpending, Category, Tag } from "@/types/domain";
import { BudgetBar } from "./budget-bar";
import { StatusMessage } from "./status-message";

type Row = { id: string; name: string; is_active: boolean; budget: number | null };

export function BudgetManager() {
  const month = currentMonth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [spending, setSpending] = useState<BudgetSpending>({ month, categories: {}, tags: {} });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState(""); const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [c, t, s] = await Promise.all([listCategories(true), listTags(true), getBudgetSpending(month)]);
    setCategories(c); setTags(t); setSpending(s);
  }, [month]);

  useEffect(() => {
    let active = true;
    Promise.all([listCategories(true), listTags(true), getBudgetSpending(month)])
      .then(([c, t, s]) => { if (active) { setCategories(c); setTags(t); setSpending(s); } })
      .catch(() => { if (active) setError("無法載入預算資料。"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [month]);

  async function save(kind: "category" | "tag", row: Row, text: string) {
    setError(""); setMessage("");
    let budget: number | null;
    try { budget = parseBudgetInput(text); } catch { setError("預算必須是大於 0 的金額，最多到小數第 2 位；留空代表不設定。"); return false; }
    try {
      await (kind === "category" ? setCategoryBudget : setTagBudget)(row.id, budget);
      setMessage(budget == null ? `已移除「${row.name}」的預算。` : `「${row.name}」預算已設為 ${formatMoney(budget)}。`);
      await load();
      return true;
    } catch (cause) {
      setError(cause instanceof Error && cause.message.includes("012_budgets") ? cause.message : "無法儲存預算，請稍後再試。");
      return false;
    }
  }

  if (loading) return <div className="card flex min-h-48 items-center justify-center"><LoaderCircle className="animate-spin text-moss-600" aria-label="正在載入預算" /></div>;

  // Disabled items stay listed only while they still carry a budget, so it can be removed.
  const categoryRows: Row[] = categories.filter((c) => c.is_active || c.monthly_budget_twd != null).map((c) => ({ id: c.id, name: c.name, is_active: c.is_active, budget: c.monthly_budget_twd ?? null }));
  const tagRows: Row[] = tags.filter((t) => t.is_active || t.budget_twd != null).map((t) => ({ id: t.id, name: `#${t.name}`, is_active: t.is_active, budget: t.budget_twd ?? null }));
  const monthBudget = categoryRows.reduce((total, row) => total + (row.budget ?? 0), 0);
  const monthSpentInBudgets = categoryRows.reduce((total, row) => total + (row.budget != null ? spending.categories[row.id] ?? 0 : 0), 0);

  return <div className="space-y-5">
    <StatusMessage message={error || message} error={Boolean(error)} />
    <section className="card">
      <div className="flex items-center gap-2"><PiggyBank size={20} className="text-coral" /><h2 className="text-lg font-bold">分類每月預算</h2></div>
      <p className="muted mt-1">{formatMonthZh(month)}的花費，依「一般＋攤提」計算（與統計頁的費用認列相同）。留空代表不設定預算。</p>
      {monthBudget > 0 && <div className="mt-4 rounded-2xl bg-moss-50 p-4"><BudgetBar spent={monthSpentInBudgets} budget={monthBudget} spentLabel="有預算的分類本月共花" /></div>}
      <div className="mt-4 divide-y divide-stone-100">
        {categoryRows.length ? categoryRows.map((row) => <BudgetRow key={row.id} row={row} spent={spending.categories[row.id] ?? 0} spentLabel="本月已花" onSave={(text) => save("category", row, text)} />) : <p className="py-8 text-center text-stone-400">尚未建立分類，可到設定頁新增。</p>}
      </div>
    </section>
    <section className="card">
      <div className="flex items-center gap-2"><Hash size={20} className="text-coral" /><h2 className="text-lg font-bold">Tag 預算</h2></div>
      <p className="muted mt-1">Tag 預算不分月份，計算所有帶有該 Tag 的帳目總和（一般＋攤提，含已排程的未來攤提）。</p>
      <div className="mt-4 divide-y divide-stone-100">
        {tagRows.length ? tagRows.map((row) => <BudgetRow key={row.id} row={row} spent={spending.tags[row.id] ?? 0} spentLabel="累計已花" onSave={(text) => save("tag", row, text)} />) : <p className="py-8 text-center text-stone-400">尚未建立 Tag，可到設定頁新增。</p>}
      </div>
    </section>
  </div>;
}

function BudgetRow({ row, spent, spentLabel, onSave }: { row: Row; spent: number; spentLabel: string; onSave: (text: string) => Promise<boolean> }) {
  const saved = row.budget == null ? "" : String(row.budget);
  const [text, setText] = useState(saved);
  const [saving, setSaving] = useState(false);
  const inputId = `budget-${row.id}`;
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setSaving(true);
    await onSave(text);
    setSaving(false);
  }
  return <form onSubmit={submit} className="space-y-2 py-4">
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={inputId} className="min-w-0 flex-1 truncate font-medium">{row.name}{!row.is_active && <span className="ml-2 text-xs text-stone-400">（停用）</span>}</label>
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <span className="text-sm text-stone-500">NT$</span>
        <input id={inputId} className="field min-h-10 px-3 py-2 sm:w-36" type="number" min="1" step="1" inputMode="decimal" value={text} onChange={(event) => setText(event.target.value)} placeholder="未設定" aria-label={`${row.name} 預算`} />
        <button type="submit" className="btn-primary min-h-10 shrink-0 px-3 py-2 text-sm" disabled={saving || text === saved}>{saving ? <LoaderCircle className="animate-spin" size={16} /> : <Save size={16} />}儲存</button>
      </div>
    </div>
    <BudgetBar spent={spent} budget={row.budget} spentLabel={spentLabel} />
  </form>;
}
