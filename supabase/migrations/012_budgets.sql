-- Budgets: a monthly limit per category and an overall (not monthly) limit per tag, in TWD.
-- Additive only: both columns start empty (no budget), and existing data is untouched.
alter table public.categories
  add column if not exists monthly_budget_twd numeric(20, 2)
  check (monthly_budget_twd is null or monthly_budget_twd > 0);

alter table public.tags
  add column if not exists budget_twd numeric(20, 2)
  check (budget_twd is null or budget_twd > 0);

notify pgrst, 'reload schema';
