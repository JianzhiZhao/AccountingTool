"use client";

import { useEffect, useState } from "react";
import { LoaderCircle, RotateCcw, Save, SlidersHorizontal } from "lucide-react";
import { getFormDefaults, saveFormDefaults } from "@/lib/data";
import { MAX_DATE_OFFSET_DAYS, type ExpenseFormDefaults } from "@/lib/form-defaults";
import { MAX_DAILY_PERIODS, MAX_MONTHLY_PERIODS } from "@/lib/amortization";
import type { Category, EnabledCurrency, Tag } from "@/types/domain";
import { StatusMessage } from "./status-message";

// Text inputs keep strings while editing; empty means "not set".
type Draft = {
  expense_type: "general" | "prepaid";
  item_name: string;
  date_offset_days: string;
  amount: string;
  currency_code: string;
  exchange_rate_to_twd: string;
  category_id: string;
  note: string;
  tag_ids: string[];
  amortization_unit: "month" | "day";
  amortization_periods: string;
};

const DATE_LABELS = ["今天", "昨天", "前天"];

function toDraft(d: ExpenseFormDefaults, categories: Category[], currencies: EnabledCurrency[], tags: Tag[]): Draft {
  const activeCategory = categories.some((c) => c.id === d.category_id && c.is_active);
  const activeCurrency = d.currency_code === "TWD" || currencies.some((c) => c.code === d.currency_code && c.is_active);
  const activeTags = new Set(tags.filter((t) => t.is_active).map((t) => t.id));
  return {
    expense_type: d.expense_type ?? "general",
    item_name: d.item_name ?? "",
    date_offset_days: String(d.date_offset_days ?? 0),
    amount: d.amount === undefined ? "" : String(d.amount),
    currency_code: activeCurrency ? d.currency_code ?? "" : "",
    exchange_rate_to_twd: activeCurrency && d.exchange_rate_to_twd !== undefined ? String(d.exchange_rate_to_twd) : "",
    category_id: activeCategory ? d.category_id ?? "" : "",
    note: d.note ?? "",
    tag_ids: (d.tag_ids ?? []).filter((id) => activeTags.has(id)),
    amortization_unit: d.amortization_unit ?? "month",
    amortization_periods: d.amortization_periods === undefined ? "" : String(d.amortization_periods),
  };
}

function fromDraft(draft: Draft): ExpenseFormDefaults {
  const result: ExpenseFormDefaults = {};
  if (draft.expense_type === "prepaid") {
    result.expense_type = "prepaid";
    result.amortization_unit = draft.amortization_unit;
    if (draft.amortization_periods.trim()) result.amortization_periods = Number(draft.amortization_periods);
  }
  if (draft.item_name.trim()) result.item_name = draft.item_name.trim();
  if (Number(draft.date_offset_days) > 0) result.date_offset_days = Number(draft.date_offset_days);
  if (draft.amount.trim()) result.amount = Number(draft.amount);
  if (draft.currency_code) result.currency_code = draft.currency_code;
  if (draft.currency_code && draft.currency_code !== "TWD" && draft.exchange_rate_to_twd.trim()) result.exchange_rate_to_twd = Number(draft.exchange_rate_to_twd);
  if (draft.category_id) result.category_id = draft.category_id;
  if (draft.note.trim()) result.note = draft.note.trim();
  if (draft.tag_ids.length) result.tag_ids = draft.tag_ids;
  return result;
}

export function ExpenseDefaultsSection({ categories, currencies, tags }: { categories: Category[]; currencies: EnabledCurrency[]; tags: Tag[] }) {
  const [saved, setSaved] = useState<ExpenseFormDefaults | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getFormDefaults()
      .then((defaults) => { if (active) setSaved(defaults); })
      .catch(() => { if (active) { setSaved({}); setError("無法載入目前的預設值，儲存將會覆蓋原設定。"); } });
    return () => { active = false; };
  }, []);

  // Build the editable copy once the saved defaults arrive.
  const form = draft ?? (saved ? toDraft(saved, categories, currencies, tags) : null);
  if (!form) return <section className="card flex min-h-32 items-center justify-center lg:col-span-2"><LoaderCircle className="animate-spin text-moss-600" aria-label="正在載入記一筆預設值" /></section>;

  const activeCategories = categories.filter((c) => c.is_active);
  const activeCurrencies = currencies.filter((c) => c.is_active && c.code !== "TWD");
  const activeTags = tags.filter((t) => t.is_active);
  const selectedCurrency = currencies.find((c) => c.code === form.currency_code);
  const maxPeriods = form.amortization_unit === "month" ? MAX_MONTHLY_PERIODS : MAX_DAILY_PERIODS;

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft({ ...form!, [key]: value, ...(key === "currency_code" ? { exchange_rate_to_twd: "" } : {}) });
    setMessage("");
  }
  function toggleTag(id: string) {
    change("tag_ids", form!.tag_ids.includes(id) ? form!.tag_ids.filter((tagId) => tagId !== id) : [...form!.tag_ids, id]);
  }
  async function persist(next: ExpenseFormDefaults, done: string) {
    setSaving(true); setError(""); setMessage("");
    try {
      await saveFormDefaults(next);
      setSaved(next); setDraft(null); setMessage(done);
    } catch (cause) {
      setError(cause instanceof Error && !cause.message.startsWith("[") ? cause.message : "預設值格式不正確，請檢查金額、匯率與期數。");
    } finally {
      setSaving(false);
    }
  }
  function submit(event: React.FormEvent) {
    event.preventDefault();
    void persist(fromDraft(form!), "記一筆預設值已儲存，下次開啟記一筆就會自動帶入。");
  }
  function reset() {
    if (!window.confirm("清除所有記一筆預設值？")) return;
    void persist({}, "已清除記一筆預設值。");
  }

  return <section className="card lg:col-span-2">
    <div className="flex items-center gap-2"><SlidersHorizontal size={20} className="text-coral" /><h2 className="text-lg font-bold">記一筆預設值</h2></div>
    <p className="muted mt-1">開啟記一筆時自動帶入這些內容；留空的欄位維持原本的行為。停用的分類、幣別或 Tag 不會被帶入。</p>
    <form onSubmit={submit} className="mt-5 space-y-5">
      <div><p className="label">帳目類型</p><div className="grid grid-cols-2 gap-2">
        {(["general", "prepaid"] as const).map((type) => <button key={type} type="button" aria-pressed={form.expense_type === type} onClick={() => change("expense_type", type)} className={`rounded-2xl border p-3 text-left ${form.expense_type === type ? "border-moss-500 bg-moss-50" : "border-stone-200"}`}><span className="font-semibold">{type === "general" ? "一般支出" : "預付支出"}</span></button>)}
      </div></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label" htmlFor="default-item-name">項目名稱</label><input className="field" id="default-item-name" maxLength={100} value={form.item_name} onChange={(e) => change("item_name", e.target.value)} placeholder="不指定" /></div>
        <div><label className="label" htmlFor="default-date">{form.expense_type === "prepaid" ? "付款日期" : "日期"}</label><select className="field" id="default-date" value={form.date_offset_days} onChange={(e) => change("date_offset_days", e.target.value)}>{Array.from({ length: MAX_DATE_OFFSET_DAYS + 1 }, (_, days) => <option key={days} value={days}>{DATE_LABELS[days] ?? `${days} 天前`}</option>)}</select></div>
        <div><label className="label" htmlFor="default-category">分類</label><select className="field" id="default-category" value={form.category_id} onChange={(e) => change("category_id", e.target.value)}><option value="">不指定（第一個分類）</option>{activeCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label" htmlFor="default-amount">金額</label><input className="field" id="default-amount" type="number" min="0.0001" step="0.0001" inputMode="decimal" value={form.amount} onChange={(e) => change("amount", e.target.value)} placeholder="不指定" /></div>
        <div><label className="label" htmlFor="default-currency">幣別</label><select className="field" id="default-currency" value={form.currency_code} onChange={(e) => change("currency_code", e.target.value)}><option value="">不指定</option><option value="TWD">TWD</option>{activeCurrencies.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}</select></div>
        {form.currency_code && form.currency_code !== "TWD" && <div className="sm:col-span-2"><label className="label" htmlFor="default-rate">1 {form.currency_code} 可換多少 TWD</label><input className="field" id="default-rate" type="number" min="0.00000001" step="0.00000001" inputMode="decimal" value={form.exchange_rate_to_twd} onChange={(e) => change("exchange_rate_to_twd", e.target.value)} placeholder={`留空使用幣別預設匯率（${selectedCurrency?.default_exchange_rate_to_twd ?? 1}）`} /></div>}
      </div>
      {form.expense_type === "prepaid" && <div className="grid gap-4 rounded-2xl bg-moss-50 p-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="default-amortization-unit">攤提單位</label><select className="field" id="default-amortization-unit" value={form.amortization_unit} onChange={(e) => change("amortization_unit", e.target.value as "month" | "day")}><option value="month">每月</option><option value="day">每日</option></select></div>
        <div><label className="label" htmlFor="default-amortization-periods">期數</label><input className="field" id="default-amortization-periods" type="number" min="1" max={maxPeriods} step="1" value={form.amortization_periods} onChange={(e) => change("amortization_periods", e.target.value)} placeholder="不指定（12）" /></div>
        <p className="text-xs text-stone-500 sm:col-span-2">攤提開始日期會跟付款日期相同。</p>
      </div>}
      <div><label className="label" htmlFor="default-note">備註</label><textarea className="field min-h-20 resize-y" id="default-note" maxLength={500} value={form.note} onChange={(e) => change("note", e.target.value)} placeholder="不指定" /></div>
      <div><p className="label">預先選好的 Tag</p>{activeTags.length ? <div className="flex flex-wrap gap-2">{activeTags.map((tag) => { const selected = form.tag_ids.includes(tag.id); return <button key={tag.id} type="button" aria-pressed={selected} onClick={() => toggleTag(tag.id)} className={`rounded-full border px-3 py-1.5 text-sm transition ${selected ? "border-moss-500 bg-moss-100 text-moss-700" : "border-stone-200 bg-stone-50 text-stone-500 hover:border-moss-500"}`}>#{tag.name}</button>; })}</div> : <p className="text-sm text-stone-400">尚未建立啟用中的 Tag。</p>}</div>
      <StatusMessage message={error || message} error={Boolean(error)} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? <LoaderCircle className="animate-spin" size={18} /> : <Save size={18} />}儲存預設值</button>
        <button type="button" className="btn-secondary" disabled={saving} onClick={reset}><RotateCcw size={18} />清除全部</button>
      </div>
    </form>
  </section>;
}
