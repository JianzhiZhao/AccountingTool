import { BudgetManager } from "@/components/budget-manager";
export const metadata = { title: "預算" };
export default function BudgetPage() { return <><header className="mb-6"><p className="mb-1 text-sm font-medium text-moss-700">替每個分類與 Tag 設定上限</p><h1 className="page-title">預算</h1></header><BudgetManager /></>; }
