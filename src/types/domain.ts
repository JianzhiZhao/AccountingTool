export type Category = {
  id: string;
  user_id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  /** Monthly limit in TWD; null or missing means no budget. */
  monthly_budget_twd?: number | null;
  created_at: string;
  updated_at: string;
};

export type EnabledCurrency = {
  user_id: string;
  code: string;
  is_active: boolean;
  default_exchange_rate_to_twd: number;
  created_at: string;
  updated_at: string;
};

export type Tag = {
  id: string;
  user_id: string;
  name: string;
  is_active: boolean;
  sort_order: number;
  /** Overall limit in TWD across all months; null or missing means no budget. */
  budget_twd?: number | null;
  created_at: string;
  updated_at: string;
};

export type ExpenseType = "general" | "prepaid" | "amortized";
export type AmortizationUnit = "month" | "day";

export type Expense = {
  id: string;
  user_id: string;
  item_name: string;
  expense_date: string;
  amount: number;
  currency_code: string;
  category_id: string;
  note: string;
  exchange_rate_to_twd: number;
  amount_twd: number;
  expense_type: ExpenseType;
  parent_expense_id: string | null;
  amortization_unit: AmortizationUnit | null;
  amortization_periods: number | null;
  amortization_start_date: string | null;
  amortization_sequence: number | null;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, "id" | "name" | "is_active"> | null;
  tags?: Pick<Tag, "id" | "name">[];
};

export type FavoriteTemplate = {
  id: string;
  user_id: string;
  item_name: string;
  is_active: boolean;
  default_amount: number;
  currency_code: string;
  category_id: string;
  note: string;
  default_exchange_rate_to_twd: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, "id" | "name" | "is_active"> | null;
  tags?: Pick<Tag, "id" | "name">[];
};

export type FavoriteInput = {
  item_name: string;
  default_amount: number;
  currency_code: string;
  category_id: string;
  note: string;
  default_exchange_rate_to_twd: number;
  sort_order: number;
  tag_ids: string[];
};

export type UserSettings = {
  user_id: string;
  base_currency: "TWD";
  timezone: "Asia/Taipei";
  created_at: string;
  updated_at: string;
};

export type ExpenseInput = {
  item_name: string;
  expense_date: string;
  amount: number;
  currency_code: string;
  category_id: string;
  note: string;
  exchange_rate_to_twd: number;
  tag_ids: string[];
  expense_type?: "general" | "prepaid";
  amortization_unit?: AmortizationUnit | null;
  amortization_periods?: number | null;
  amortization_start_date?: string | null;
};

export type ImportedExpenseRecord = {
  id: string;
  item_name: string;
  expense_date: string;
  amount: number;
  currency_code: string;
  category_id: string;
  note: string;
  exchange_rate_to_twd: number;
  expense_type: ExpenseType;
  parent_expense_id: string | null;
  amortization_unit: AmortizationUnit | null;
  amortization_periods: number | null;
  amortization_start_date: string | null;
  amortization_sequence: number | null;
  tag_ids: string[];
  created_at: string;
  updated_at: string;
};

export type ExpenseFilters = {
  query: string;
  from: string;
  to: string;
  categoryId: string;
  currencyCode: string;
  tagId: string;
  expenseTypes: ExpenseType[];
  includeFutureAmortized: boolean;
};

/** Recognized spending (general + amortized) in TWD, keyed by category or tag id. */
export type BudgetSpending = {
  month: string;
  categories: Record<string, number>;
  tags: Record<string, number>;
};
