import * as XLSX from 'xlsx';
import {
  BudgetRow,
  CategorySummaryRow,
  CurrencyCode,
  FlagItem,
  ProjectMetadata,
  ReconciliationResult,
  Transaction,
} from '../types/finance';
import { formatMonthLabel } from './analytics';
import { formatCurrency } from './currency';
import { RawRowInput } from './validation';

function pickField(record: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(record);
  for (const candidate of candidates) {
    const matchedKey = keys.find(
      (k) => k.trim().toLowerCase().replace(/[\s_-]+/g, '') === candidate
    );
    if (matchedKey !== undefined) {
      return record[matchedKey];
    }
  }
  return undefined;
}

export async function parseSpreadsheetFile(file: File): Promise<RawRowInput[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', raw: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded file has no sheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
    raw: true,
  });

  if (jsonRows.length === 0) {
    throw new Error('No data rows found in the uploaded file.');
  }

  return jsonRows.map((record, index) => ({
    rowNumber: index + 2, // Header is row 1
    date: pickField(record, ['date', 'transactiondate', 'txndate', 'postingdate']),
    description: pickField(record, ['description', 'desc', 'narration', 'memo', 'details', 'particulars']),
    amount: pickField(record, ['amount', 'amt', 'debit', 'value', 'spend']),
    category: pickField(record, ['category', 'cat', 'group']),
    merchant: pickField(record, ['merchant', 'payee', 'vendor', 'store']),
  }));
}

export interface ExcelReportPayload {
  project: ProjectMetadata;
  currency: CurrencyCode;
  selectedMonth: string;
  transactions: Transaction[];
  budgets: BudgetRow[];
  categorySummary: CategorySummaryRow[];
  flags: FlagItem[];
  reconciliation: ReconciliationResult;
}

export function downloadExcelReport(payload: ExcelReportPayload): void {
  const wb = XLSX.utils.book_new();
  const {
    project,
    currency,
    selectedMonth,
    transactions,
    budgets,
    categorySummary,
    flags,
    reconciliation,
  } = payload;

  const totalSpend = transactions.reduce((s, t) => s + t.amount, 0);
  const totalBudget = budgets.reduce((s, b) => s + b.budget, 0);
  const totalRemaining = totalBudget - totalSpend;
  const breaches = budgets.filter((b) => b.utilizationPct > 100).length;

  // 1. Cover Sheet
  const coverRows = [
    ['EXPENSE AND BUDGET TRACKER — MONTHLY FINANCIAL REPORT'],
    [],
    ['Project Identity'],
    ['Application Title', 'Expense and Budget Tracker'],
    ['Project ID', project.projectId],
    ['Team ID', project.teamId],
    ['Company', project.company],
    ['College', project.college],
    [],
    ['Report Scope & Metadata'],
    ['Report Period', formatMonthLabel(selectedMonth)],
    ['Currency', currency],
    ['Generated Timestamp', new Date().toLocaleString()],
    [],
    ['Executive Financial Summary'],
    ['Total Spend', formatCurrency(totalSpend, currency)],
    ['Total Budget', formatCurrency(totalBudget, currency)],
    ['Remaining Budget', formatCurrency(totalRemaining, currency)],
    ['Budget Breaches (>100%)', breaches],
    ['Flagged Alerts Count', flags.length],
    [],
    ['Reconciliation Integrity Check'],
    [
      'Import Ledger (Imported = Valid + Rejected)',
      reconciliation.importMatched ? 'MATCHED' : `MISMATCH (${reconciliation.importDifference.toFixed(2)})`,
    ],
    ['Imported Total', reconciliation.importedTotal],
    ['Valid Imported Total', reconciliation.validTotal],
    ['Rejected Total', reconciliation.rejectedTotal],
    [
      'Summary Ledger (Category Summary = Register)',
      reconciliation.summaryMatched ? 'MATCHED' : `MISMATCH (${reconciliation.summaryDifference.toFixed(2)})`,
    ],
    ['Category Summary Total', reconciliation.categorySummaryTotal],
    ['Register Total', reconciliation.registerTotal],
  ];
  const wsCover = XLSX.utils.aoa_to_sheet(coverRows);
  wsCover['!cols'] = [{ wch: 42 }, { wch: 44 }];
  XLSX.utils.book_append_sheet(wb, wsCover, 'Cover');

  // 2. Expense Register Sheet
  const registerData = transactions.map((tx) => ({
    Row: tx.rowNumber,
    Date: tx.date,
    Description: tx.description,
    Merchant: tx.merchant,
    Category: tx.category,
    Amount: tx.amount,
    Source: tx.source,
  }));
  const wsRegister = XLSX.utils.json_to_sheet(
    registerData.length > 0
      ? registerData
      : [{ Message: 'No transactions in selected period' }]
  );
  wsRegister['!cols'] = [
    { wch: 8 },
    { wch: 13 },
    { wch: 36 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
    { wch: 10 },
  ];
  XLSX.utils.book_append_sheet(wb, wsRegister, 'Expense Register');

  // 3. Budget Table Sheet
  const budgetData = budgets.map((b) => ({
    Category: b.category,
    MonthlyBudget: b.budget,
    ActualSpend: b.actual,
    Remaining: b.remaining,
    UtilizationPct: `${b.utilizationPct.toFixed(1)}%`,
    Status: b.statusLabel,
  }));
  const wsBudget = XLSX.utils.json_to_sheet(budgetData);
  wsBudget['!cols'] = [
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsBudget, 'Budget Table');

  // 4. Category Summary Sheet
  const catData = categorySummary.map((c) => ({
    Category: c.category,
    Transactions: c.count,
    TotalSpend: c.total,
    SharePct: `${c.sharePct.toFixed(1)}%`,
    AverageSpend: c.average,
  }));
  const wsCat = XLSX.utils.json_to_sheet(
    catData.length > 0 ? catData : [{ Message: 'No category data' }]
  );
  wsCat['!cols'] = [
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 12 },
    { wch: 16 },
  ];
  XLSX.utils.book_append_sheet(wb, wsCat, 'Category Summary');

  // 5. Flags Sheet
  const flagsData = flags.map((f) => ({
    Type: f.type.toUpperCase(),
    Severity: f.severity.toUpperCase(),
    Title: f.title,
    Detail: f.detail,
    Category: f.category ?? '',
    Month: f.month ?? '',
    Amount: f.amount ?? '',
  }));
  const wsFlags = XLSX.utils.json_to_sheet(
    flagsData.length > 0 ? flagsData : [{ Status: 'No flags detected for this period' }]
  );
  wsFlags['!cols'] = [
    { wch: 14 },
    { wch: 10 },
    { wch: 40 },
    { wch: 46 },
    { wch: 16 },
    { wch: 12 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsFlags, 'Flags');

  const safePeriod = selectedMonth === 'ALL' ? 'All_Months' : selectedMonth;
  XLSX.writeFile(wb, `Expense_Budget_Report_${safePeriod}.xlsx`);
}
