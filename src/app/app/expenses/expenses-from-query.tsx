"use client";

import { useSearchParams } from "next/navigation";
import { ExpensesManager } from "@/components/expenses-manager";

export function ExpensesFromQuery() {
  const initialExpenseId = useSearchParams().get("expense") ?? undefined;
  return <ExpensesManager initialExpenseId={initialExpenseId} />;
}
