// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AnalyticsDashboard } from "../analytics-dashboard";

const FOOD = "11111111-1111-4111-8111-111111111111", FUN = "22222222-2222-4222-8222-222222222222", TRIP = "33333333-3333-4333-8333-333333333333";
const mocks = vi.hoisted(() => ({ listExpenses: vi.fn(), listCategories: vi.fn(), listTags: vi.fn(), getBudgetSpending: vi.fn() }));
vi.mock("@/lib/data", () => mocks);
vi.mock("recharts", () => {
  const Component = () => null;
  return { Bar: Component, BarChart: Component, CartesianGrid: Component, Cell: Component, Legend: Component, Line: Component, LineChart: Component, Pie: Component, PieChart: Component, ResponsiveContainer: Component, Tooltip: Component, XAxis: Component, YAxis: Component };
});
const row = (id: string, name: string, extra: object) => ({ id, user_id: "u", name, is_active: true, sort_order: 0, created_at: "", updated_at: "", ...extra });

describe("AnalyticsDashboard budgets", () => {
  afterEach(() => { cleanup(); vi.clearAllMocks(); });

  it("shows category and tag budgets with the gap, most used first", async () => {
    mocks.listExpenses.mockResolvedValue([]);
    mocks.listCategories.mockResolvedValue([row(FOOD, "餐飲", { monthly_budget_twd: 5000 }), row(FUN, "娛樂", { monthly_budget_twd: 1000 })]);
    mocks.listTags.mockResolvedValue([row(TRIP, "滑雪", { budget_twd: 30000 })]);
    mocks.getBudgetSpending.mockResolvedValue({ month: "2026-12", categories: { [FOOD]: 1000, [FUN]: 1500 }, tags: { [TRIP]: 12000 } });
    render(<AnalyticsDashboard />);

    expect(await screen.findByText(/分類預算/)).toBeTruthy();
    expect(screen.getByText("1 項超支")).toBeTruthy();
    const names = screen.getAllByText(/^(餐飲|娛樂)$/).map((node) => node.textContent);
    expect(names).toEqual(["娛樂", "餐飲"]);
    expect(screen.getAllByText(/^超支 /).map((node) => node.textContent)).toEqual([expect.stringContaining("500")]);
    expect(screen.getByText("Tag 預算 · 累計")).toBeTruthy();
    expect(screen.getByText(/剩 .*18,000/)).toBeTruthy();
  });

  it("links to the budget page when nothing is budgeted", async () => {
    mocks.listExpenses.mockResolvedValue([]);
    mocks.listCategories.mockResolvedValue([row(FOOD, "餐飲", {})]);
    mocks.listTags.mockResolvedValue([]);
    mocks.getBudgetSpending.mockResolvedValue({ month: "2026-12", categories: {}, tags: {} });
    render(<AnalyticsDashboard />);
    expect((await screen.findByRole("link", { name: "尚未設定預算，前往設定" })).getAttribute("href")).toBe("/app/budget");
  });
});
