import {
  BudgetLimit,
  BudgetRow,
  BudgetStatusLevel,
  Transaction,
  UNCATEGORIZED,
} from '../types/finance';
import { round2 } from './validation';

export const DEFAULT_BUDGETS: BudgetLimit[] = [
  { category: 'Groceries', monthlyLimit: 12000 },
  { category: 'Rent', monthlyLimit: 28000 },
  { category: 'Utilities', monthlyLimit: 5500 },
  { category: 'Transport', monthlyLimit: 5000 },
  { category: 'Dining', monthlyLimit: 6500 },
  { category: 'Entertainment', monthlyLimit: 3500 },
  { category: 'Health', monthlyLimit: 4000 },
  { category: 'Shopping', monthlyLimit: 8000 },
  { category: 'Subscriptions', monthlyLimit: 2500 },
];

export interface RemainingVariance {
  amount: number;
  isOver: boolean;
  label: 'Over' | 'Remaining';
}

export function computeRemainingVariance(
  budget: number,
  actual: number
): RemainingVariance {
  const diff = round2(budget - actual);
  const isOver = round2(actual - budget) > 0;
  return {
    amount: Math.abs(diff) + 0,
    isOver,
    label: isOver ? 'Over' : 'Remaining',
  };
}

export function getBudgetStatusLevel(utilizationPct: number): {
  status: BudgetStatusLevel;
  statusLabel: string;
} {
  if (utilizationPct > 100) {
    return { status: 'red', statusLabel: 'Over Budget' };
  }
  if (utilizationPct >= 80) {
    return { status: 'amber', statusLabel: 'Near Limit' };
  }
  return { status: 'green', statusLabel: 'On Track' };
}

export function computeBudgetTable(
  transactions: Transaction[],
  budgets: BudgetLimit[],
  selectedMonth: string // 'YYYY-MM' or 'ALL'
): BudgetRow[] {
  const monthSet = new Set<string>();
  const actualByCategory: Record<string, number> = {};

  for (const tx of transactions) {
    const txMonth = tx.date.slice(0, 7);
    if (selectedMonth === 'ALL' || txMonth === selectedMonth) {
      monthSet.add(txMonth);
      actualByCategory[tx.category] = round2((actualByCategory[tx.category] ?? 0) + tx.amount);
    }
  }

  const monthMultiplier = selectedMonth === 'ALL' ? Math.max(1, monthSet.size) : 1;

  const rows: BudgetRow[] = budgets.map((b) => {
    const budget = round2(b.monthlyLimit * monthMultiplier);
    const actual = round2(actualByCategory[b.category] ?? 0);
    const remaining = round2(budget - actual);
    const utilizationPct =
      budget > 0 ? round2((actual / budget) * 100) : actual > 0 ? 100 : 0;
    const { status, statusLabel } = getBudgetStatusLevel(utilizationPct);

    return {
      category: b.category,
      budget,
      actual,
      remaining,
      utilizationPct,
      status,
      statusLabel,
    };
  });

  return rows;
}

export interface BudgetOverview {
  rows: BudgetRow[];
  uncategorizedActual: number;
  totalMonthlyLimit: number;
  totalBudget: number;
  totalActualAllTransactions: number;
  totalRemaining: number;
  totalUtilizationPct: number;
}

export function computeBudgetOverview(
  transactions: Transaction[],
  budgets: BudgetLimit[],
  selectedMonth: string // 'YYYY-MM' or 'ALL'
): BudgetOverview {
  const rows = computeBudgetTable(transactions, budgets, selectedMonth);

  const scopedTransactions =
    selectedMonth === 'ALL'
      ? transactions
      : transactions.filter((t) => t.date.startsWith(selectedMonth));

  const budgetedCategories = new Set(budgets.map((b) => b.category));
  let uncategorizedActual = 0;
  let totalActualAllTransactions = 0;

  for (const tx of scopedTransactions) {
    totalActualAllTransactions = round2(totalActualAllTransactions + tx.amount);
    if (tx.category === UNCATEGORIZED || !budgetedCategories.has(tx.category)) {
      uncategorizedActual = round2(uncategorizedActual + tx.amount);
    }
  }

  const totalMonthlyLimit = round2(
    budgets.reduce((s, b) => s + b.monthlyLimit, 0)
  );
  const totalBudget = round2(rows.reduce((s, r) => s + r.budget, 0));
  const totalRemaining = round2(totalBudget - totalActualAllTransactions);
  const totalUtilizationPct =
    totalBudget > 0 ? round2((totalActualAllTransactions / totalBudget) * 100) : 0;

  return {
    rows,
    uncategorizedActual,
    totalMonthlyLimit,
    totalBudget,
    totalActualAllTransactions,
    totalRemaining,
    totalUtilizationPct,
  };
}
