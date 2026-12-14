// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BudgetManager } from "../budget-manager";

const FOOD = "11111111-1111-4111-8111-111111111111", OLD = "22222222-2222-4222-8222-222222222222", TRIP = "33333333-3333-4333-8333-333333333333";
const mocks = vi.hoisted(() => ({ listCategories: vi.fn(), listTags: vi.fn(), getBudgetSpending: vi.fn(), setCategoryBudget: vi.fn(), setTagBudget: vi.fn() }));
vi.mock("@/lib/data", () => mocks);

const row = (id: string, name: string, extra: object) => ({ id, user_id: "u", name, sort_order: 0, created_at: "", updated_at: "", ...extra });

describe("BudgetManager", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listCategories.mockResolvedValue([row(FOOD, "餐飲", { is_active: true, monthly_budget_twd: 5000 }), row(OLD, "舊分類", { is_active: false, monthly_budget_twd: null })]);
    mocks.listTags.mockResolvedValue([row(TRIP, "滑雪", { is_active: true, budget_twd: null })]);
    mocks.getBudgetSpending.mockResolvedValue({ month: "2026-12", categories: { [FOOD]: 6200 }, tags: { [TRIP]: 12000 } });
    mocks.setCategoryBudget.mockResolvedValue(undefined);
    mocks.setTagBudget.mockResolvedValue(undefined);
  });

  it("shows spending against each budget, including overspending", async () => {
    render(<BudgetManager />);
    expect((await screen.findAllByText(/超支 NT\$1,200|超支 \$1,200/)).length).toBeGreaterThan(0);
    expect((screen.getByLabelText("餐飲 預算") as HTMLInputElement).value).toBe("5000");
    expect(screen.queryByText("舊分類")).toBeNull();
    expect(screen.getByText(/累計已花/).textContent).toContain("12,000");
  });

  it("saves a tag budget and clears a category budget", async () => {
    render(<BudgetManager />);
    fireEvent.change(await screen.findByLabelText("#滑雪 預算"), { target: { value: "30000" } });
    fireEvent.click(screen.getAllByRole("button", { name: "儲存" })[1]);
    await waitFor(() => expect(mocks.setTagBudget).toHaveBeenCalledWith(TRIP, 30000));

    fireEvent.change(screen.getByLabelText("餐飲 預算"), { target: { value: "" } });
    fireEvent.click(screen.getAllByRole("button", { name: "儲存" })[0]);
    await waitFor(() => expect(mocks.setCategoryBudget).toHaveBeenCalledWith(FOOD, null));
  });

  it("rejects an invalid budget without saving", async () => {
    render(<BudgetManager />);
    const input = await screen.findByLabelText("餐飲 預算");
    fireEvent.change(input, { target: { value: "0" } });
    // The browser's own min check blocks this too; submit directly to test the app's guard.
    fireEvent.submit(input.closest("form")!);
    expect((await screen.findByRole("alert")).textContent).toContain("大於 0");
    expect(mocks.setCategoryBudget).not.toHaveBeenCalled();
  });
});
