// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reorderById, SettingsManager } from "../settings-manager";

const { getFormDefaults, reorderCategories, reorderTags, saveFormDefaults, toggleCurrency, toggleTag } = vi.hoisted(() => ({
  getFormDefaults: vi.fn().mockResolvedValue({}),
  saveFormDefaults: vi.fn().mockResolvedValue(undefined),
  reorderCategories: vi.fn().mockResolvedValue(undefined),
  reorderTags: vi.fn().mockResolvedValue(undefined),
  toggleCurrency: vi.fn().mockResolvedValue(undefined),
  toggleTag: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/data", () => ({
  listCategories: vi.fn().mockResolvedValue([
    { id: "11111111-1111-4111-8111-111111111111", user_id: "dev-user", name: "餐飲", is_active: true, sort_order: 0, created_at: "2026-08-21", updated_at: "2026-08-21" },
    { id: "22222222-2222-4222-8222-222222222222", user_id: "dev-user", name: "交通", is_active: true, sort_order: 1, created_at: "2026-08-21", updated_at: "2026-08-21" },
  ]),
  listCurrencies: vi.fn().mockResolvedValue([
    { user_id: "dev-user", code: "TWD", is_active: true, default_exchange_rate_to_twd: 1, created_at: "2026-08-21", updated_at: "2026-08-21" },
    { user_id: "dev-user", code: "JPY", is_active: true, default_exchange_rate_to_twd: 0.22, created_at: "2026-08-21", updated_at: "2026-08-21" },
  ]),
  listTags: vi.fn().mockResolvedValue([
    { id: "33333333-3333-4333-8333-333333333333", user_id: "dev-user", name: "工作", is_active: true, sort_order: 0, created_at: "2026-08-21", updated_at: "2026-08-21" },
    { id: "44444444-4444-4444-8444-444444444444", user_id: "dev-user", name: "旅遊", is_active: false, sort_order: 1, created_at: "2026-08-21", updated_at: "2026-08-21" },
  ]),
  saveCategory: vi.fn(),
  toggleCategory: vi.fn(),
  deleteCategory: vi.fn(),
  reorderCategories,
  saveTag: vi.fn(),
  deleteTag: vi.fn(),
  reorderTags,
  toggleCurrency,
  toggleTag,
  getFormDefaults,
  saveFormDefaults,
}));

describe("SettingsManager currency defaults", () => {
  afterEach(cleanup);
  beforeEach(() => { toggleCurrency.mockClear(); toggleTag.mockClear(); reorderCategories.mockClear(); reorderTags.mockClear(); });

  it("saves the default rate for an enabled currency", async () => {
    render(<SettingsManager />);

    const input = await screen.findByLabelText("JPY 預設匯率");
    expect((input as HTMLInputElement).value).toBe("0.22");
    fireEvent.change(input, { target: { value: "0.215" } });
    fireEvent.click(screen.getAllByRole("button", { name: "儲存" })[0]);

    await waitFor(() => expect(toggleCurrency).toHaveBeenCalledWith("JPY", true, 0.215));
  });

  it("requires a positive default rate before enabling a currency", async () => {
    render(<SettingsManager />);

    fireEvent.click((await screen.findAllByRole("button", { name: "啟用" }))[0]);

    expect(await screen.findByText(/請為 USD 輸入大於 0/)).toBeTruthy();
    expect(toggleCurrency).not.toHaveBeenCalledWith("USD", true, expect.anything());
  });

  it("shows drag handles for categories and reorders their data", async () => {
    render(<SettingsManager />);
    expect(await screen.findByRole("button", { name: "拖拉排序分類 餐飲" })).toBeTruthy();
    const reordered = reorderById([
      { id: "11111111-1111-4111-8111-111111111111" },
      { id: "22222222-2222-4222-8222-222222222222" },
    ], "11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222");
    expect(reordered.map((item) => item.id)).toEqual(["22222222-2222-4222-8222-222222222222", "11111111-1111-4111-8111-111111111111"]);
  });

  it("shows drag handles for tags", async () => {
    render(<SettingsManager />);
    expect(await screen.findByRole("button", { name: "拖拉排序Tag 工作" })).toBeTruthy();
  });

  it("disables an active tag without deleting it", async () => {
    render(<SettingsManager />);
    fireEvent.click(await screen.findByRole("button", { name: "停用 Tag 工作" }));
    await waitFor(() => expect(toggleTag).toHaveBeenCalledWith("33333333-3333-4333-8333-333333333333", false));
  });

  it("enables an inactive tag again", async () => {
    render(<SettingsManager />);
    fireEvent.click(await screen.findByRole("button", { name: "啟用 Tag 旅遊" }));
    await waitFor(() => expect(toggleTag).toHaveBeenCalledWith("44444444-4444-4444-8444-444444444444", true));
  });
});

describe("SettingsManager expense form defaults", () => {
  afterEach(cleanup);
  beforeEach(() => { saveFormDefaults.mockClear(); getFormDefaults.mockResolvedValue({}); });

  it("saves every chosen field and skips the ones left empty", async () => {
    render(<SettingsManager />);
    fireEvent.click(await screen.findByRole("button", { name: "預付支出" }));
    fireEvent.change(screen.getByLabelText("項目名稱"), { target: { value: "午餐" } });
    fireEvent.change(screen.getByLabelText("付款日期"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("分類"), { target: { value: "22222222-2222-4222-8222-222222222222" } });
    fireEvent.change(screen.getByLabelText("金額"), { target: { value: "120" } });
    fireEvent.change(screen.getByLabelText("幣別"), { target: { value: "JPY" } });
    fireEvent.change(screen.getByLabelText("1 JPY 可換多少 TWD"), { target: { value: "0.21" } });
    fireEvent.change(screen.getByLabelText("期數"), { target: { value: "6" } });
    fireEvent.click(screen.getByRole("button", { name: "#工作" }));
    expect(screen.queryByRole("button", { name: "#旅遊" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "儲存預設值" }));

    await waitFor(() => expect(saveFormDefaults).toHaveBeenCalledWith({
      expense_type: "prepaid", amortization_unit: "month", amortization_periods: 6, item_name: "午餐", date_offset_days: 1,
      amount: 120, currency_code: "JPY", exchange_rate_to_twd: 0.21, category_id: "22222222-2222-4222-8222-222222222222",
      tag_ids: ["33333333-3333-4333-8333-333333333333"],
    }));
    expect(await screen.findByText(/記一筆預設值已儲存/)).toBeTruthy();
  });

  it("shows saved defaults and drops references to disabled tags", async () => {
    getFormDefaults.mockResolvedValue({ item_name: "咖啡", tag_ids: ["33333333-3333-4333-8333-333333333333", "44444444-4444-4444-8444-444444444444"] });
    render(<SettingsManager />);
    expect((await screen.findByLabelText("項目名稱") as HTMLInputElement).value).toBe("咖啡");
    expect(screen.getByRole("button", { name: "#工作" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "儲存預設值" }));
    await waitFor(() => expect(saveFormDefaults).toHaveBeenCalledWith({ item_name: "咖啡", tag_ids: ["33333333-3333-4333-8333-333333333333"] }));
  });
});
