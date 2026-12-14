import { z } from "zod";
import { monthToDateRange, todayInTaipei } from "@/lib/date";

/** Spending that counts against a budget: recognized expense, same as the default analytics view. */
export const BUDGET_EXPENSE_TYPES = ["general", "amortized"] as const;

export const budgetAmountSchema = z.coerce.number({ invalid_type_error: "請輸入預算金額" })
  .positive("預算必須大於 0")
  .max(1_000_000_000_000, "預算金額過大")
  .refine((value) => Number.isInteger(Math.round(value * 100)) && Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, "預算最多到小數第 2 位");

/** Parses a budget input: empty means "no budget". */
export function parseBudgetInput(text: string): number | null {
  return text.trim() === "" ? null : budgetAmountSchema.parse(text);
}

export function currentMonth(now = new Date()) {
  return todayInTaipei(now).slice(0, 7);
}

export function monthRange(month: string) {
  return monthToDateRange(month);
}

export function formatMonthZh(month: string) {
  const [year, value] = month.split("-");
  return `${year} 年 ${Number(value)} 月`;
}

export type BudgetStatus = { spent: number; budget: number | null; remaining: number | null; ratio: number | null; over: boolean };

export function budgetStatus(spent: number, budget: number | null | undefined): BudgetStatus {
  if (budget == null || !(budget > 0)) return { spent, budget: null, remaining: null, ratio: null, over: false };
  const remaining = budget - spent;
  return { spent, budget, remaining, ratio: spent / budget, over: remaining < 0 };
}

export const numericBudget = (value: unknown) => value == null || value === "" ? null : Number(value);
