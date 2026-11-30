import {
  BudgetLimit,
  CategorySummaryRow,
  FlagItem,
  PeriodSummaryRow,
  PivotTableData,
  ReconciliationResult,
  Transaction,
  UNCATEGORIZED,
} from '../types/finance';
import { computeBudgetTable } from './budgeting';
import { round2 } from './validation';

export function getAvailableMonths(transactions: Transaction[]): string[] {
  const set = new Set<string>();
  for (const tx of transactions) {
    if (tx.date.length >= 7) {
      set.add(tx.date.slice(0, 7));
    }
  }
  return Array.from(set).sort();
}

export function formatMonthLabel(ym: string): string {
  if (ym === 'ALL') return 'All Months';
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return ym;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function getIsoWeekKey(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function computeCategorySummary(
  transactions: Transaction[],
  selectedMonth = 'ALL'
): CategorySummaryRow[] {
  const filtered =
    selectedMonth === 'ALL'
      ? transactions
      : transactions.filter((t) => t.date.startsWith(selectedMonth));

  const grandTotal = round2(filtered.reduce((acc, t) => acc + t.amount, 0));
  const map: Record<string, { count: number; total: number }> = {};

  for (const tx of filtered) {
    if (!map[tx.category]) {
      map[tx.category] = { count: 0, total: 0 };
    }
    map[tx.category].count += 1;
    map[tx.category].total = round2(map[tx.category].total + tx.amount);
  }

  return Object.entries(map)
    .map(([category, info]) => ({
      category,
      count: info.count,
      total: info.total,
      sharePct: grandTotal > 0 ? round2((info.total / grandTotal) * 100) : 0,
      average: info.count > 0 ? round2(info.total / info.count) : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

export function computePeriodSummary(
  transactions: Transaction[],
  granularity: 'monthly' | 'weekly'
): PeriodSummaryRow[] {
  const map: Record<string, { count: number; total: number }> = {};

  for (const tx of transactions) {
    const key =
      granularity === 'monthly' ? tx.date.slice(0, 7) : getIsoWeekKey(tx.date);
    if (!map[key]) {
      map[key] = { count: 0, total: 0 };
    }
    map[key].count += 1;
    map[key].total = round2(map[key].total + tx.amount);
  }

  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, info]) => ({
      period,
      count: info.count,
      total: info.total,
    }));
}

export function computePivotTable(transactions: Transaction[]): PivotTableData {
  const months = getAvailableMonths(transactions);
  const categorySet = new Set<string>();
  const cells: Record<string, Record<string, number>> = {};
  const rowTotals: Record<string, number> = {};
  const colTotals: Record<string, number> = {};
  let grandTotal = 0;

  for (const m of months) {
    colTotals[m] = 0;
  }

  for (const tx of transactions) {
    const m = tx.date.slice(0, 7);
    const cat = tx.category;
    categorySet.add(cat);
    if (!cells[cat]) cells[cat] = {};
    cells[cat][m] = round2((cells[cat][m] ?? 0) + tx.amount);
    rowTotals[cat] = round2((rowTotals[cat] ?? 0) + tx.amount);
    colTotals[m] = round2((colTotals[m] ?? 0) + tx.amount);
    grandTotal = round2(grandTotal + tx.amount);
  }

  const categories = Array.from(categorySet).sort(
    (a, b) => (rowTotals[b] ?? 0) - (rowTotals[a] ?? 0)
  );

  return {
    months,
    categories,
    cells,
    rowTotals,
    colTotals,
    grandTotal,
  };
}

export function computeTopMerchants(
  transactions: Transaction[],
  selectedMonth = 'ALL',
  limit = 5
): { merchant: string; total: number; count: number }[] {
  const filtered =
    selectedMonth === 'ALL'
      ? transactions
      : transactions.filter((t) => t.date.startsWith(selectedMonth));

  const map: Record<string, { total: number; count: number }> = {};
  for (const tx of filtered) {
    const m = tx.merchant.trim() || 'Unknown';
    if (!map[m]) map[m] = { total: 0, count: 0 };
    map[m].total = round2(map[m].total + tx.amount);
    map[m].count += 1;
  }

  return Object.entries(map)
    .map(([merchant, v]) => ({ merchant, total: v.total, count: v.count }))
    .sort((a, b) => b.total - a.total)
    .slice(0, limit);
}

export function findDuplicateTransactionIds(transactions: Transaction[]): Set<string> {
  const groups: Record<string, string[]> = {};
  for (const tx of transactions) {
    const key = `${tx.date}|${tx.description.trim().toLowerCase()}|${tx.amount.toFixed(2)}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(tx.id);
  }
  const dupIds = new Set<string>();
  for (const ids of Object.values(groups)) {
    if (ids.length > 1) {
      for (const id of ids) dupIds.add(id);
    }
  }
  return dupIds;
}

export interface OutlierDetail {
  transaction: Transaction;
  mean: number;
  stdDev: number;
  threshold: number;
}

export function findCategoryOutliers(transactions: Transaction[]): OutlierDetail[] {
  const byCat: Record<string, Transaction[]> = {};
  for (const tx of transactions) {
    if (!byCat[tx.category]) byCat[tx.category] = [];
    byCat[tx.category].push(tx);
  }

  const outliers: OutlierDetail[] = [];
  for (const list of Object.values(byCat)) {
    if (list.length < 3) continue;
    const mean = list.reduce((s, t) => s + t.amount, 0) / list.length;
    const variance =
      list.reduce((s, t) => s + Math.pow(t.amount - mean, 2), 0) / list.length;
    const stdDev = Math.sqrt(variance);
    if (stdDev <= 0) continue;
    const threshold = mean + 2 * stdDev;

    for (const tx of list) {
      if (tx.amount > threshold) {
        outliers.push({
          transaction: tx,
          mean: round2(mean),
          stdDev: round2(stdDev),
          threshold: round2(threshold),
        });
      }
    }
  }

  return outliers.sort((a, b) => b.transaction.amount - a.transaction.amount);
}

export function detectAllFlags(
  transactions: Transaction[],
  budgets: BudgetLimit[],
  selectedMonth = 'ALL'
): FlagItem[] {
  const flags: FlagItem[] = [];
  const scopeTx =
    selectedMonth === 'ALL'
      ? transactions
      : transactions.filter((t) => t.date.startsWith(selectedMonth));

  // 1. Overspent categories
  const budgetRows = computeBudgetTable(transactions, budgets, selectedMonth);
  for (const row of budgetRows) {
    if (row.utilizationPct > 100) {
      flags.push({
        id: `flag-over-${row.category}`,
        type: 'overspent',
        severity: 'red',
        title: `${row.category} exceeded budget (${row.utilizationPct.toFixed(1)}%)`,
        detail: `Actual ${row.actual.toFixed(2)} vs Budget ${row.budget.toFixed(2)}`,
        category: row.category,
        month: selectedMonth,
        amount: Math.abs(row.remaining),
      });
    }
  }

  // 2. Uncategorized transactions
  for (const tx of scopeTx) {
    if (tx.category === UNCATEGORIZED) {
      flags.push({
        id: `flag-uncat-${tx.id}`,
        type: 'uncategorized',
        severity: 'amber',
        title: `Uncategorized: ${tx.description}`,
        detail: `${tx.date} · Merchant: ${tx.merchant}`,
        category: UNCATEGORIZED,
        transactionId: tx.id,
        month: tx.date.slice(0, 7),
        amount: tx.amount,
      });
    }
  }

  // 3. Duplicates
  const dupGroups: Record<string, Transaction[]> = {};
  for (const tx of scopeTx) {
    const key = `${tx.date}|${tx.description.trim().toLowerCase()}|${tx.amount.toFixed(2)}`;
    if (!dupGroups[key]) dupGroups[key] = [];
    dupGroups[key].push(tx);
  }
  for (const group of Object.values(dupGroups)) {
    if (group.length > 1) {
      const sample = group[0];
      flags.push({
        id: `flag-dup-${sample.id}`,
        type: 'duplicate',
        severity: 'amber',
        title: `Possible duplicate (${group.length}x): ${sample.description}`,
        detail: `${sample.date} · ${sample.category}`,
        category: sample.category,
        transactionId: sample.id,
        month: sample.date.slice(0, 7),
        amount: sample.amount,
      });
    }
  }

  // 4. Statistical Outliers (> mean + 2 * std dev per category across register)
  const allOutliers = findCategoryOutliers(transactions);
  for (const out of allOutliers) {
    if (selectedMonth !== 'ALL' && !out.transaction.date.startsWith(selectedMonth)) {
      continue;
    }
    flags.push({
      id: `flag-outlier-${out.transaction.id}`,
      type: 'outlier',
      severity: 'red',
      title: `Outlier in ${out.transaction.category}: ${out.transaction.description}`,
      detail: `Exceeds category threshold ${out.threshold.toFixed(2)} (mean ${out.mean.toFixed(2)} + 2σ)`,
      category: out.transaction.category,
      transactionId: out.transaction.id,
      month: out.transaction.date.slice(0, 7),
      amount: out.transaction.amount,
    });
  }

  return flags;
}

export function computeReconciliation(
  transactions: Transaction[],
  importedTotal: number,
  validImportedTotal: number,
  rejectedTotal: number
): ReconciliationResult {
  const registerTotal = round2(transactions.reduce((s, t) => s + t.amount, 0));
  const categorySummary = computeCategorySummary(transactions, 'ALL');
  const categorySummaryTotal = round2(
    categorySummary.reduce((s, c) => s + c.total, 0)
  );

  const importDifference = round2(importedTotal - (validImportedTotal + rejectedTotal));
  const summaryDifference = round2(categorySummaryTotal - registerTotal);

  return {
    importedTotal: round2(importedTotal),
    validTotal: round2(validImportedTotal),
    rejectedTotal: round2(rejectedTotal),
    importDifference,
    importMatched: Math.abs(importDifference) < 0.01,
    categorySummaryTotal,
    registerTotal,
    summaryDifference,
    summaryMatched: Math.abs(summaryDifference) < 0.01,
  };
}
