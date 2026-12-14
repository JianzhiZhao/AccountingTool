-- Initial values for the "記一筆" form, edited on the settings page.
-- Additive only: existing rows get an empty object, and no other table changes.
alter table public.user_settings
  add column if not exists expense_form_defaults jsonb not null default '{}'::jsonb;

alter table public.user_settings
  drop constraint if exists user_settings_expense_form_defaults_object;
alter table public.user_settings
  add constraint user_settings_expense_form_defaults_object
  check (jsonb_typeof(expense_form_defaults) = 'object' and pg_column_size(expense_form_defaults) <= 16384);

-- Make sure every existing account has its settings row.
insert into public.user_settings (user_id) select id from auth.users on conflict do nothing;
