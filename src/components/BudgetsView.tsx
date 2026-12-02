import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, AlertOctagon, Plus } from 'lucide-react';
import {
  BudgetLimit,
  CurrencyCode,
  Transaction,
} from '../types/finance';
import { formatMonthLabel } from '../utils/analytics';
import {
  computeBudgetOverview,
  computeRemainingVariance,
  getBudgetStatusLevel,
} from '../utils/budgeting';
import { formatCurrency } from '../utils/currency';

interface BudgetsViewProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  selectedMonth: string;
  availableMonths: string[];
  onChangeMonth: (month: string) => void;
  onUpdateBudgets: (budgets: BudgetLimit[]) => void;
  currency: CurrencyCode;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({
  transactions,
  budgets,
  selectedMonth,
  availableMonths,
  onChangeMonth,
  onUpdateBudgets,
  currency,
}) => {
  const [newCategory, setNewCategory] = useState('');
  const [newLimit, setNewLimit] = useState('5000');

  const overview = computeBudgetOverview(transactions, budgets, selectedMonth);
  const {
    rows,
    uncategorizedActual,
    totalMonthlyLimit,
    totalBudget,
    totalActualAllTransactions,
    totalUtilizationPct,
  } = overview;

  const totalVariance = computeRemainingVariance(
    totalBudget,
    totalActualAllTransactions
  );
  const overallStatus = getBudgetStatusLevel(totalUtilizationPct);

  const handleLimitChange = (category: string, val: string) => {
    const parsed = Number(val);
    const safeLimit = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    onUpdateBudgets(
      budgets.map((b) =>
        b.category === category ? { ...b, monthlyLimit: safeLimit } : b
      )
    );
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = newCategory.trim();
    const lim = Number(newLimit);
    if (!cat || !Number.isFinite(lim) || lim < 0) return;
    if (budgets.some((b) => b.category.toLowerCase() === cat.toLowerCase())) return;
    onUpdateBudgets([...budgets, { category: cat, monthlyLimit: lim }]);
    setNewCategory('');
    setNewLimit('5000');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
            Monthly Category Budgets
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Green (&lt;80% On Track) · Amber (80–100% Near Limit) · Red (&gt;100% Over Budget)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <label
            htmlFor="budget-month-select"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Period
          </label>
          <select
            id="budget-month-select"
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
        </div>
      </div>

      {/* Summary Totals Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Period Budget</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {formatCurrency(totalBudget, currency)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Spend (All Transactions)</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {formatCurrency(totalActualAllTransactions, currency)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Remaining / Over</div>
          <div
            className={`font-mono text-xl font-semibold tabular-nums mt-1 ${
              totalVariance.isOver
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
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
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Overall Utilization</div>
          <div className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {totalUtilizationPct.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Budgets Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-3 text-right">Monthly Limit (Editable)</th>
                <th className="py-3 px-3 text-right">
                  {selectedMonth === 'ALL' ? 'Period Budget' : 'Budget'}
                </th>
                <th className="py-3 px-3 text-right">Actual</th>
                <th className="py-3 px-3 text-right">Remaining / Over</th>
                <th className="py-3 px-3 min-w-[160px]">Utilization</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => {
                const limitObj = budgets.find((b) => b.category === row.category);
                const variance = computeRemainingVariance(row.budget, row.actual);
                const barWidth = Math.min(100, Math.max(0, row.utilizationPct));

                const statusStyles =
                  row.status === 'red'
                    ? 'text-red-700 dark:text-red-400'
                    : row.status === 'amber'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400';

                const barColor =
                  row.status === 'red'
                    ? 'bg-red-600'
                    : row.status === 'amber'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';

                return (
                  <tr key={row.category} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {row.category}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        aria-label={`Monthly limit for ${row.category}`}
                        value={limitObj?.monthlyLimit ?? 0}
                        onChange={(e) => handleLimitChange(row.category, e.target.value)}
                        className="w-28 px-2.5 py-1.5 text-right font-mono text-xs tabular-nums rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                      {formatCurrency(row.budget, currency)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(row.actual, currency)}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono text-xs tabular-nums font-medium whitespace-nowrap ${
                        variance.isOver
                          ? 'text-red-600 dark:text-red-400'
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
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full ${barColor} transition-all`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="font-mono text-xs tabular-nums w-14 text-right text-slate-700 dark:text-slate-300">
                          {row.utilizationPct.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusStyles}`}>
                        {row.status === 'red' ? (
                          <AlertOctagon className="w-3.5 h-3.5" />
                        ) : row.status === 'amber' ? (
                          <AlertTriangle className="w-3.5 h-3.5" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>{row.statusLabel}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}

              {/* Extra Row: Uncategorized (no budget limit) */}
              <tr className="bg-slate-50/60 dark:bg-slate-800/30">
                <td className="py-3 px-4 font-medium text-amber-700 dark:text-amber-400">
                  Uncategorized
                </td>
                <td className="py-3 px-3 text-right text-xs text-slate-500 dark:text-slate-400">
                  No budget limit
                </td>
                <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  —
                </td>
                <td className="py-3 px-3 text-right font-mono text-xs tabular-nums font-medium text-slate-900 dark:text-slate-100">
                  {formatCurrency(uncategorizedActual, currency)}
                </td>
                <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  —
                </td>
                <td className="py-3 px-3 text-xs text-slate-400 dark:text-slate-500">
                  —
                </td>
                <td className="py-3 px-4 whitespace-nowrap text-xs font-medium">
                  {uncategorizedActual > 0 ? (
                    <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Unbudgeted</span>
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">None</span>
                  )}
                </td>
              </tr>
            </tbody>

            {/* Total (all transactions) Row */}
            <tfoot>
              <tr className="border-t-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-semibold">
                <td className="py-3.5 px-4 text-slate-900 dark:text-slate-50">
                  Total (all transactions)
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-200">
                  {formatCurrency(totalMonthlyLimit, currency)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-900 dark:text-slate-50">
                  {formatCurrency(totalBudget, currency)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-teal-700 dark:text-teal-400">
                  {formatCurrency(totalActualAllTransactions, currency)}
                </td>
                <td
                  className={`py-3.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap ${
                    totalVariance.isOver
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {formatCurrency(totalVariance.amount, currency)}
                  {totalVariance.isOver && (
                    <span className="ml-1.5 font-sans font-semibold text-red-600 dark:text-red-400">
                      Over
                    </span>
                  )}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-800 dark:text-slate-200">
                  {totalUtilizationPct.toFixed(1)}%
                </td>
                <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                  <span
                    className={
                      overallStatus.status === 'red'
                        ? 'text-red-700 dark:text-red-400'
                        : overallStatus.status === 'amber'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }
                  >
                    {overallStatus.statusLabel}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Add New Budget Category */}
      <form
        onSubmit={handleAddCategory}
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Add Custom Category
          </label>
          <input
            type="text"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="e.g. Travel"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="w-40">
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Monthly Limit
          </label>
          <input
            type="number"
            min={0}
            value={newLimit}
            onChange={(e) => setNewLimit(e.target.value)}
            className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          <span>Add Budget Category</span>
        </button>
      </form>
    </div>
  );
};
