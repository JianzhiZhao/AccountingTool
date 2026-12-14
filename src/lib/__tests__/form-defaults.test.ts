import { describe, expect, it } from "vitest";
import { applyFormDefaults, formDefaultsSchema, parseFormDefaults } from "../form-defaults";
import { shiftDate } from "../date";
import type { ExpenseInput } from "@/types/domain";

const cat = (id: string, is_active = true) => ({ id, user_id: "u", name: id, is_active, sort_order: 0, created_at: "", updated_at: "" });
const tag = (id: string, is_active = true) => ({ id, user_id: "u", name: id, is_active, sort_order: 0, created_at: "", updated_at: "" });
const A = "11111111-1111-4111-8111-111111111111", B = "22222222-2222-4222-8222-222222222222", T1 = "33333333-3333-4333-8333-333333333333", T2 = "44444444-4444-4444-8444-444444444444";
const base: ExpenseInput = { item_name: "", expense_date: "2026-12-14", amount: 0, currency_code: "TWD", category_id: A, note: "", exchange_rate_to_twd: 1, tag_ids: [], expense_type: "general", amortization_unit: null, amortization_periods: null, amortization_start_date: null };
const context = {
  categories: [cat(A), cat(B, false)],
  currencies: [{ user_id: "u", code: "JPY", is_active: true, default_exchange_rate_to_twd: 0.22, created_at: "", updated_at: "" }, { user_id: "u", code: "USD", is_active: false, default_exchange_rate_to_twd: 32, created_at: "", updated_at: "" }],
  tags: [tag(T1), tag(T2, false)],
  today: "2026-12-14",
};

describe("form defaults", () => {
  it("keeps the form unchanged when nothing is set", () => {
    expect(applyFormDefaults(base, {}, context)).toEqual(base);
  });

  it("applies every field, using relative dates and the currency's default rate", () => {
    const result = applyFormDefaults(base, { item_name: "午餐", date_offset_days: 1, amount: 120, note: "公司", currency_code: "JPY", tag_ids: [T1], expense_type: "prepaid", amortization_unit: "day", amortization_periods: 30 }, context);
    expect(result).toMatchObject({ item_name: "午餐", expense_date: "2026-12-13", amount: 120, note: "公司", currency_code: "JPY", exchange_rate_to_twd: 0.22, tag_ids: [T1], expense_type: "prepaid", amortization_unit: "day", amortization_periods: 30, amortization_start_date: "2026-12-13" });
  });

  it("skips disabled categories, currencies and tags", () => {
    const result = applyFormDefaults(base, { category_id: B, currency_code: "USD", tag_ids: [T1, T2] }, context);
    expect(result).toMatchObject({ category_id: A, currency_code: "TWD", exchange_rate_to_twd: 1, tag_ids: [T1] });
  });

  it("uses a custom exchange rate when set", () => {
    expect(applyFormDefaults(base, { currency_code: "JPY", exchange_rate_to_twd: 0.2 }, context).exchange_rate_to_twd).toBe(0.2);
  });

  it("drops invalid stored fields instead of failing", () => {
    expect(parseFormDefaults({ item_name: "OK", amount: -5, date_offset_days: 99, tag_ids: ["bad"], unknown: 1 })).toEqual({ item_name: "OK" });
    expect(parseFormDefaults(null)).toEqual({});
    expect(parseFormDefaults([1])).toEqual({});
  });

  it("rejects invalid defaults on save", () => {
    expect(formDefaultsSchema.safeParse({ amount: 0 }).success).toBe(false);
    expect(formDefaultsSchema.safeParse({ amortization_unit: "month", amortization_periods: 500 }).success).toBe(false);
    expect(formDefaultsSchema.safeParse({ extra: true }).success).toBe(false);
    expect(formDefaultsSchema.safeParse({ amount: 10, tag_ids: [T1] }).success).toBe(true);
  });

  it("shifts dates across month and year boundaries", () => {
    expect(shiftDate("2026-01-01", -1)).toBe("2025-12-31");
    expect(shiftDate("2026-03-01", -1)).toBe("2026-02-28");
  });
});
