import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import {
  BudgetLimit,
  CurrencyCode,
  FlagType,
  NavSection,
  ProjectMetadata,
  ReconciliationResult,
  RegisterFilterPreset,
  ReportsSubTab,
  Transaction,
} from '../types/finance';
import {
  computeCategorySummary,
  computePeriodSummary,
  computePivotTable,
  detectAllFlags,
  formatMonthLabel,
} from '../utils/analytics';
import { computeBudgetTable, computeRemainingVariance } from '../utils/budgeting';
import { formatCurrency } from '../utils/currency';
import { downloadExcelReport } from '../utils/excelExport';
import { BrandLogo } from './BrandLogo';
import { ReconciliationPanel } from './ReconciliationPanel';

interface ReportsViewProps {
  activeTab: ReportsSubTab;
  onChangeTab: (tab: ReportsSubTab) => void;
  transactions: Transaction[];
  budgets: BudgetLimit[];
  selectedMonth: string;
  availableMonths: string[];
  onChangeMonth: (month: string) => void;
  currency: CurrencyCode;
  project: ProjectMetadata;
  reconciliation: ReconciliationResult;
  onNavigate: (
    section: NavSection,
    options?: { registerPreset?: RegisterFilterPreset }
  ) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  activeTab,
  onChangeTab,
  transactions,
  budgets,
  selectedMonth,
  availableMonths,
  onChangeMonth,
  currency,
  project,
  reconciliation,
  onNavigate,
}) => {
  const [periodGranularity, setPeriodGranularity] = useState<'monthly' | 'weekly'>('monthly');
  const [flagTypeFilter, setFlagTypeFilter] = useState<'all' | FlagType>('all');

  const scopedTransactions =
    selectedMonth === 'ALL'
      ? transactions
      : transactions.filter((t) => t.date.startsWith(selectedMonth));

  const categorySummary = computeCategorySummary(transactions, selectedMonth);
  const budgetRows = computeBudgetTable(transactions, budgets, selectedMonth);
  const periodRows = computePeriodSummary(transactions, periodGranularity);
  const pivot = computePivotTable(transactions);
  const flags = detectAllFlags(transactions, budgets, selectedMonth);

  const totalSpend = scopedTransactions.reduce((s, t) => s + t.amount, 0);
  const totalBudget = budgetRows.reduce((s, b) => s + b.budget, 0);
  const totalVariance = computeRemainingVariance(totalBudget, totalSpend);

  const flagCounts: Record<FlagType, number> = {
    overspent: flags.filter((f) => f.type === 'overspent').length,
    uncategorized: flags.filter((f) => f.type === 'uncategorized').length,
    duplicate: flags.filter((f) => f.type === 'duplicate').length,
    outlier: flags.filter((f) => f.type === 'outlier').length,
  };

  const visibleFlags =
    flagTypeFilter === 'all'
      ? flags
      : flags.filter((f) => f.type === flagTypeFilter);

  const handleDownloadExcel = () => {
    void downloadExcelReport({
      project,
      currency,
      selectedMonth,
      transactions: scopedTransactions,
      budgets: budgetRows,
      categorySummary,
      flags,
      reconciliation,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Controls (hidden on print) */}
      <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
            Reports, Summaries &amp; Flags
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Printable monthly report, multi-sheet Excel export, pivot table, and anomaly alerts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Report period"
            value={selectedMonth}
            onChange={(e) => onChangeMonth(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">All Months ({availableMonths.length})</option>
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {formatMonthLabel(m)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Download Excel</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </div>

      {/* Sub-Tabs (hidden on print) */}
      <div className="no-print inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
        {(
          [
            { id: 'monthly', label: 'Monthly Report' },
            { id: 'summaries', label: 'Summaries & Pivot' },
            { id: 'flags', label: `Flags & Alerts (${flags.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: MONTHLY REPORT (PRINTABLE) */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          {/* Printable Branded Header */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 print-break-inside-avoid">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-start gap-3.5">
                <BrandLogo size={42} className="shrink-0" />
                <div>
                  <h2 className="font-display font-bold text-xl text-slate-900 dark:text-slate-50">
                    Expense and Budget Tracker
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Project ID: <span className="font-mono font-semibold">{project.projectId}</span>
                    {' · '}
                    Team ID: <span className="font-mono font-semibold">{project.teamId}</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Company: {project.company}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    College: {project.college}
                  </p>
                </div>
              </div>

              <div className="text-left md:text-right text-xs text-slate-500 dark:text-slate-400 shrink-0">
                <div className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                  Monthly Financial Statement
                </div>
                <div className="mt-0.5">Period: {formatMonthLabel(selectedMonth)}</div>
                <div>Currency: {currency} · Generated {new Date().toLocaleDateString()}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Total Spend</div>
                <div className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                  {formatCurrency(totalSpend, currency)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Total Budget</div>
                <div className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                  {formatCurrency(totalBudget, currency)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Remaining / Over</div>
                <div
                  className={`font-mono text-lg font-semibold tabular-nums mt-0.5 ${
                    totalVariance.isOver ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {formatCurrency(totalVariance.amount, currency)}
                  {totalVariance.isOver && (
                    <span className="ml-1.5 font-sans text-xs font-semibold text-red-600 dark:text-red-400">
                      Over
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Active Flags</div>
                <div className="font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-0.5">
                  {flags.length}
                </div>
              </div>
            </div>
          </div>

          <div className="print-break-inside-avoid">
            <ReconciliationPanel reconciliation={reconciliation} currency={currency} />
          </div>

          {/* Report Category Summary Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden print-break-inside-avoid">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                Category Summary — {formatMonthLabel(selectedMonth)}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-3 text-right">Transactions</th>
                    <th className="py-2.5 px-3 text-right">Total Spend</th>
                    <th className="py-2.5 px-3 text-right">Share %</th>
                    <th className="py-2.5 px-4 text-right">Average</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categorySummary.map((c) => (
                    <tr key={c.category}>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {c.category}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                        {c.count}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-medium">
                        {formatCurrency(c.total, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                        {c.sharePct.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(c.average, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Report Budget Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden print-break-inside-avoid">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                Budget Utilization Table — {formatMonthLabel(selectedMonth)}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <th className="py-2.5 px-4">Category</th>
                    <th className="py-2.5 px-3 text-right">Budget</th>
                    <th className="py-2.5 px-3 text-right">Actual</th>
                    <th className="py-2.5 px-3 text-right">Remaining / Over</th>
                    <th className="py-2.5 px-3 text-right">Utilization</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {budgetRows.map((b) => {
                    const variance = computeRemainingVariance(b.budget, b.actual);
                    return (
                    <tr key={b.category}>
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100">
                        {b.category}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                        {formatCurrency(b.budget, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-medium">
                        {formatCurrency(b.actual, currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                          variance.isOver
                            ? 'text-red-600 dark:text-red-400 font-medium'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {formatCurrency(variance.amount, currency)}
                        {variance.isOver && (
                          <span className="ml-1.5 font-sans font-semibold text-red-600 dark:text-red-400">
                            Over
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                        {b.utilizationPct.toFixed(1)}%
                      </td>
                      <td
                        className={`py-2.5 px-4 text-xs font-semibold ${
                          b.status === 'red'
                            ? 'text-red-600 dark:text-red-400'
                            : b.status === 'amber'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {b.statusLabel}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Report Flags Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden print-break-inside-avoid">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                Audit Flags — {formatMonthLabel(selectedMonth)} ({flags.length})
              </h3>
            </div>
            {flags.length === 0 ? (
              <div className="p-5 text-sm text-slate-500 dark:text-slate-400">
                No flags recorded for this period.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {flags.map((f) => (
                  <div key={f.id} className="px-5 py-2.5 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        [{f.type.toUpperCase()}] {f.title}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 ml-2">
                        {f.detail}
                      </span>
                    </div>
                    {f.amount !== undefined && (
                      <span className="font-mono tabular-nums font-medium shrink-0">
                        {formatCurrency(f.amount, currency)}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SUMMARIES & PIVOT TABLE */}
      {activeTab === 'summaries' && (
        <div className="space-y-6">
          <ReconciliationPanel reconciliation={reconciliation} currency={currency} />

          {/* Spending by Category + Spending by Period */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                  Spending by Category ({formatMonthLabel(selectedMonth)})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-3 text-right">Count</th>
                      <th className="py-2.5 px-3 text-right">Total</th>
                      <th className="py-2.5 px-4 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {categorySummary.map((row) => (
                      <tr key={row.category}>
                        <td className="py-2.5 px-4 font-medium">{row.category}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                          {row.count}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums font-medium">
                          {formatCurrency(row.total, currency)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-slate-500">
                          {row.sharePct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                  Spending by Period
                </h2>
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setPeriodGranularity('monthly')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                      periodGranularity === 'monthly'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    onClick={() => setPeriodGranularity('weekly')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                      periodGranularity === 'weekly'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Weekly
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                      <th className="py-2.5 px-4">
                        {periodGranularity === 'monthly' ? 'Month' : 'ISO Week'}
                      </th>
                      <th className="py-2.5 px-3 text-right">Transactions</th>
                      <th className="py-2.5 px-4 text-right">Total Spend</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {periodRows.map((row) => (
                      <tr key={row.period}>
                        <td className="py-2.5 px-4 font-mono text-xs">
                          {periodGranularity === 'monthly'
                            ? formatMonthLabel(row.period)
                            : row.period}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs tabular-nums">
                          {row.count}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums font-medium">
                          {formatCurrency(row.total, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Pivot Table: Categories x Months */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                Pivot Table (Categories × Months)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cross-tabulated expenditure across all imported months with row and column totals.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 font-medium text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 sticky left-0 bg-slate-50 dark:bg-slate-800">
                      Category
                    </th>
                    {pivot.months.map((m) => (
                      <th key={m} className="py-3 px-3 text-right whitespace-nowrap">
                        {formatMonthLabel(m)}
                      </th>
                    ))}
                    <th className="py-3 px-4 text-right font-semibold whitespace-nowrap">
                      Row Total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pivot.categories.map((cat) => (
                    <tr key={cat} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 sticky left-0 bg-white dark:bg-slate-900">
                        {cat}
                      </td>
                      {pivot.months.map((m) => {
                        const val = pivot.cells[cat]?.[m] ?? 0;
                        return (
                          <td
                            key={m}
                            className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap"
                          >
                            {val > 0 ? formatCurrency(val, currency) : '—'}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatCurrency(pivot.rowTotals[cat] ?? 0, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-semibold">
                    <td className="py-3 px-4 sticky left-0 bg-slate-50 dark:bg-slate-800">
                      Column Total
                    </td>
                    {pivot.months.map((m) => (
                      <td
                        key={m}
                        className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap"
                      >
                        {formatCurrency(pivot.colTotals[m] ?? 0, currency)}
                      </td>
                    ))}
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-700 dark:text-teal-400 whitespace-nowrap">
                      {formatCurrency(pivot.grandTotal, currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FLAGS & ALERTS PANEL */}
      {activeTab === 'flags' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {(
              [
                { type: 'overspent', label: 'Overspent Categories', count: flagCounts.overspent },
                { type: 'uncategorized', label: 'Uncategorized Rows', count: flagCounts.uncategorized },
                { type: 'duplicate', label: 'Potential Duplicates', count: flagCounts.duplicate },
                { type: 'outlier', label: 'Statistical Outliers (>2σ)', count: flagCounts.outlier },
              ] as const
            ).map((card) => (
              <button
                key={card.type}
                type="button"
                onClick={() =>
                  setFlagTypeFilter((prev) => (prev === card.type ? 'all' : card.type))
                }
                className={`text-left rounded-xl border p-4 transition-colors ${
                  flagTypeFilter === card.type
                    ? 'border-teal-600 bg-teal-50/40 dark:bg-teal-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-1">
                  {card.count}
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                Clickable Flagged Items ({visibleFlags.length})
              </h2>
              {flagTypeFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFlagTypeFilter('all')}
                  className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline"
                >
                  Show all flag types
                </button>
              )}
            </div>

            {visibleFlags.length === 0 ? (
              <div className="p-8 text-center text-sm text-emerald-700 dark:text-emerald-400 flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>No flags in this filter for {formatMonthLabel(selectedMonth)}.</span>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleFlags.map((flag) => (
                  <button
                    key={flag.id}
                    type="button"
                    onClick={() => {
                      if (flag.type === 'overspent') {
                        onNavigate('budgets');
                      } else {
                        onNavigate('register', {
                          registerPreset: {
                            status: flag.type,
                            category: flag.type === 'outlier' ? flag.category : undefined,
                          },
                        });
                      }
                    }}
                    className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                        <AlertCircle
                          className={`w-4 h-4 shrink-0 ${
                            flag.severity === 'red'
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        />
                        <span className="truncate">{flag.title}</span>
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 pl-6 mt-0.5">
                        {flag.type.toUpperCase()} · {flag.detail}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {flag.amount !== undefined && (
                        <span className="font-mono text-xs tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                          {formatCurrency(flag.amount, currency)}
                        </span>
                      )}
                      <ArrowRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
