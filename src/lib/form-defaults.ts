import { z } from "zod";
import { MAX_DAILY_PERIODS, MAX_MONTHLY_PERIODS } from "@/lib/amortization";
import { shiftDate, todayInTaipei } from "@/lib/date";
import type { Category, EnabledCurrency, ExpenseInput, Tag } from "@/types/domain";

// Initial values for a new "記一筆" form. Every field is optional: an unset field
// keeps the form's built-in behaviour. Dates are relative (days before today)
// because a fixed date would be wrong the next day.
export type ExpenseFormDefaults = {
  expense_type?: "general" | "prepaid";
  item_name?: string;
  date_offset_days?: number;
  amount?: number;
  currency_code?: string;
  exchange_rate_to_twd?: number;
  category_id?: string;
  note?: string;
  tag_ids?: string[];
  amortization_unit?: "month" | "day";
  amortization_periods?: number;
};

export const MAX_DATE_OFFSET_DAYS = 7;

const fieldSchemas = {
  expense_type: z.enum(["general", "prepaid"]),
  item_name: z.string().trim().min(1).max(100),
  date_offset_days: z.number().int().min(0).max(MAX_DATE_OFFSET_DAYS),
  amount: z.number().positive().finite(),
  currency_code: z.string().regex(/^[A-Z]{3}$/),
  exchange_rate_to_twd: z.number().positive().finite(),
  category_id: z.string().uuid(),
  note: z.string().trim().min(1).max(500),
  tag_ids: z.array(z.string().uuid()).max(200),
  amortization_unit: z.enum(["month", "day"]),
  amortization_periods: z.number().int().min(1).max(Math.max(MAX_MONTHLY_PERIODS, MAX_DAILY_PERIODS)),
} satisfies Record<keyof ExpenseFormDefaults, z.ZodTypeAny>;

export const formDefaultsSchema = z.object(Object.fromEntries(
  Object.entries(fieldSchemas).map(([key, schema]) => [key, schema.optional()]),
) as { [K in keyof typeof fieldSchemas]: z.ZodOptional<(typeof fieldSchemas)[K]> }).strict().superRefine((value, context) => {
  if (value.amortization_unit && value.amortization_periods) {
    const maximum = value.amortization_unit === "month" ? MAX_MONTHLY_PERIODS : MAX_DAILY_PERIODS;
    if (value.amortization_periods > maximum) context.addIssue({ code: z.ZodIssueCode.custom, path: ["amortization_periods"], message: `期數必須介於 1 至 ${maximum}` });
  }
});

/** Reads stored defaults leniently: an invalid or unknown field is dropped, never fatal. */
export function parseFormDefaults(raw: unknown): ExpenseFormDefaults {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(fieldSchemas)) {
    const parsed = schema.safeParse((raw as Record<string, unknown>)[key]);
    if (parsed.success) result[key] = parsed.data;
  }
  return result as ExpenseFormDefaults;
}

export function hasFormDefaults(defaults: ExpenseFormDefaults) {
  return Object.keys(defaults).length > 0;
}

type Context = { categories: Category[]; currencies: EnabledCurrency[]; tags: Tag[]; today?: string };

/** Applies defaults on top of a form, skipping anything that no longer exists or is disabled. */
export function applyFormDefaults(form: ExpenseInput, defaults: ExpenseFormDefaults, { categories, currencies, tags, today = todayInTaipei() }: Context): ExpenseInput {
  const next: ExpenseInput = { ...form };
  if (defaults.item_name) next.item_name = defaults.item_name;
  if (defaults.date_offset_days !== undefined) next.expense_date = shiftDate(today, -defaults.date_offset_days);
  if (defaults.amount !== undefined) next.amount = defaults.amount;
  if (defaults.note) next.note = defaults.note;
  if (defaults.category_id && categories.some((category) => category.id === defaults.category_id && category.is_active)) next.category_id = defaults.category_id;
  const currency = defaults.currency_code === "TWD" ? { code: "TWD", default_exchange_rate_to_twd: 1 } : currencies.find((item) => item.code === defaults.currency_code && item.is_active);
  if (currency) {
    next.currency_code = currency.code;
    next.exchange_rate_to_twd = currency.code === "TWD" ? 1 : defaults.exchange_rate_to_twd ?? currency.default_exchange_rate_to_twd;
  }
  if (defaults.tag_ids) {
    const active = new Set(tags.filter((tag) => tag.is_active).map((tag) => tag.id));
    next.tag_ids = defaults.tag_ids.filter((id) => active.has(id));
  }
  if (defaults.expense_type === "prepaid") {
    next.expense_type = "prepaid";
    next.amortization_unit = defaults.amortization_unit ?? "month";
    next.amortization_periods = defaults.amortization_periods ?? 12;
    next.amortization_start_date = next.expense_date;
  }
  return next;
}
