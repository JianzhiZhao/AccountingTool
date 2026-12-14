import { describe, expect, it } from "vitest";
import { budgetStatus, currentMonth, formatMonthZh, parseBudgetInput } from "../budget";

describe("budget", () => {
  it("reports remaining and over-budget amounts", () => {
    expect(budgetStatus(300, 1000)).toEqual({ spent: 300, budget: 1000, remaining: 700, ratio: 0.3, over: false });
    expect(budgetStatus(1200, 1000)).toMatchObject({ remaining: -200, over: true });
    expect(budgetStatus(50, null)).toEqual({ spent: 50, budget: null, remaining: null, ratio: null, over: false });
  });

  it("treats an empty input as no budget and rejects invalid amounts", () => {
    expect(parseBudgetInput("")).toBeNull();
    expect(parseBudgetInput(" 5000 ")).toBe(5000);
    expect(parseBudgetInput("12.5")).toBe(12.5);
    expect(() => parseBudgetInput("0")).toThrow();
    expect(() => parseBudgetInput("-1")).toThrow();
    expect(() => parseBudgetInput("1.234")).toThrow();
  });

  it("uses the Taipei month", () => {
    expect(currentMonth(new Date("2026-11-30T16:30:00Z"))).toBe("2026-12");
    expect(formatMonthZh("2026-03")).toBe("2026 年 3 月");
  });
});
