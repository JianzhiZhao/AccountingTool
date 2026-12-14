import type { Category, EnabledCurrency, FavoriteTemplate, Tag } from "@/types/domain";
import { parseFormDefaults, type ExpenseFormDefaults } from "@/lib/form-defaults";

// Local, non-authoritative copy of the "記一筆" settings so the form can render
// instantly while fresh data loads. Supabase stays the only source of truth:
// nothing here is ever written back, and it is cleared on sign-out.
const KEY = "accounting:expense-settings:v1";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export type ExpenseSettings = [Category[], EnabledCurrency[], FavoriteTemplate[], Tag[]];

function storage() {
  try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; }
}

export function readCachedSettings(): ExpenseSettings | null {
  try {
    const raw = storage()?.getItem(KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as { savedAt?: number; data?: unknown };
    if (typeof entry.savedAt !== "number" || Date.now() - entry.savedAt > MAX_AGE_MS) return null;
    if (!Array.isArray(entry.data) || entry.data.length !== 4 || !entry.data.every(Array.isArray)) return null;
    return entry.data as ExpenseSettings;
  } catch {
    return null;
  }
}

export function writeCachedSettings(data: ExpenseSettings) {
  try { storage()?.setItem(KEY, JSON.stringify({ savedAt: Date.now(), data })); } catch { /* quota or privacy mode */ }
}

const DEFAULTS_KEY = "accounting:expense-form-defaults:v1";

export function readCachedFormDefaults(): ExpenseFormDefaults | null {
  try {
    const raw = storage()?.getItem(DEFAULTS_KEY);
    return raw ? parseFormDefaults(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function writeCachedFormDefaults(defaults: ExpenseFormDefaults) {
  try { storage()?.setItem(DEFAULTS_KEY, JSON.stringify(defaults)); } catch { /* quota or privacy mode */ }
}

export function clearCachedSettings() {
  try { storage()?.removeItem(KEY); storage()?.removeItem(DEFAULTS_KEY); } catch { /* ignore */ }
}
