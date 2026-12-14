import { Suspense } from "react";
import { ExpensesFromQuery } from "./expenses-from-query";
export const metadata = { title: "帳目" };
// Reading ?expense= on the client keeps this page static (served from the CDN).
export default function ExpensesPage() {
  return <><header className="mb-6"><p className="mb-1 text-sm font-medium text-moss-700">查找、修改與備份</p><h1 className="page-title">所有帳目</h1></header><Suspense><ExpensesFromQuery /></Suspense></>;
}
