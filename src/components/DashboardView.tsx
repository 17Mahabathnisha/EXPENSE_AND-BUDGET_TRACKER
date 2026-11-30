import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  Upload,
} from 'lucide-react';
import {
  BudgetLimit,
  CurrencyCode,
  NavSection,
  ReconciliationResult,
  RegisterFilterPreset,
  ReportsSubTab,
  Transaction,
  UNCATEGORIZED,
} from '../types/finance';
import {
  computeCategorySummary,
  computePeriodSummary,
  computeTopMerchants,
  detectAllFlags,
  formatMonthLabel,
} from '../utils/analytics';
import { computeBudgetTable } from '../utils/budgeting';
import { formatCurrency } from '../utils/currency';

interface DashboardViewProps {
  transactions: Transaction[];
  budgets: BudgetLimit[];
  selectedMonth: string;
  availableMonths: string[];
  onChangeMonth: (month: string) => void;
  currency: CurrencyCode;
  reconciliation: ReconciliationResult;
  onNavigate: (section: NavSection, options?: { reportsTab?: ReportsSubTab; registerPreset?: RegisterFilterPreset }) => void;
  onLoadSampleData: () => void;
}

const CHART_PALETTE = [
  '#0D9488',
  '#2563EB',
  '#D97706',
  '#7C3AED',
  '#059669',
  '#DC2626',
  '#0891B2',
  '#4F46E5',
  '#64748B',
  '#EA580C',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  transactions,
  budgets,
  selectedMonth,
  availableMonths,
  onChangeMonth,
  currency,
  reconciliation,
  onNavigate,
  onLoadSampleData,
}) => {
  if (transactions.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 md:p-12 text-center max-w-2xl mx-auto mt-6">
        <div className="w-12 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 flex items-center justify-center mx-auto mb-4">
          <Database className="w-6 h-6" />
        </div>
        <h2 className="font-display font-bold text-xl text-slate-900 dark:text-slate-50 mb-2">
          No imported transactions yet
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto mb-6">
          Transactions are imported from CSV or Excel files and processed automatically through the validation and categorization rules engine. Upload a spreadsheet or load the 6-month synthetic dataset to view analytics.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            Load Synthetic Sample Data
          </button>
          <button
            type="button"
            onClick={() => onNavigate('import')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>Import CSV / XLSX</span>
          </button>
        </div>
      </div>
    );
  }

  const scopedTransactions =
    selectedMonth === 'ALL'
      ? transactions
      : transactions.filter((t) => t.date.startsWith(selectedMonth));

  const totalSpend = scopedTransactions.reduce((s, t) => s + t.amount, 0);
  const budgetRows = computeBudgetTable(transactions, budgets, selectedMonth);
  const totalBudget = budgetRows.reduce((s, b) => s + b.budget, 0);
  const remaining = totalBudget - totalSpend;
  const breaches = budgetRows.filter((b) => b.utilizationPct > 100).length;
  const uncategorizedCount = scopedTransactions.filter(
    (t) => t.category === UNCATEGORIZED
  ).length;

  const monthlyTrend = computePeriodSummary(transactions, 'monthly').map((row) => ({
    month: formatMonthLabel(row.period),
    rawMonth: row.period,
    total: row.total,
  }));

  const categorySummary = computeCategorySummary(transactions, selectedMonth);
  const budgetVsActualData = budgetRows.map((b) => ({
    category: b.category,
    Budget: b.budget,
    Actual: b.actual,
  }));
  const topMerchants = computeTopMerchants(transactions, selectedMonth, 5);
  const flags = detectAllFlags(transactions, budgets, selectedMonth);

  return (
    <div className="space-y-6">
      {/* Header & Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
            Financial Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {scopedTransactions.length} transactions · {formatMonthLabel(selectedMonth)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <label
            htmlFor="dashboard-month-select"
            className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
          >
            Period
          </label>
          <select
            id="dashboard-month-select"
            value={selectedMonth}
            onChange={(e) => onChangeMonth(e.target.value)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Spend
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-1.5">
            {formatCurrency(totalSpend, currency)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {scopedTransactions.length} valid entries
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Budget
          </div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-1.5">
            {formatCurrency(totalBudget, currency)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Across {budgetRows.length} categories
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Remaining Budget
          </div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              remaining < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(remaining, currency)}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {totalBudget > 0 ? `${((totalSpend / totalBudget) * 100).toFixed(1)}% utilized` : 'No budget set'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('budgets')}
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Budget Breaches
          </div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              breaches > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {breaches}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {breaches > 0 ? 'Categories over 100%' : 'All categories within limit'}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigate('register', {
              registerPreset: { status: 'uncategorized' },
            })
          }
          className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
        >
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Uncategorized
          </div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${
              uncategorizedCount > 0
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {uncategorizedCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {uncategorizedCount > 0 ? 'Click to review in Register' : 'All transactions categorized'}
          </div>
        </button>
      </div>

      {/* Charts Grid Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Trend Line Chart */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                Monthly Spend Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Total outflow across available months
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#CBD5E1', strokeOpacity: 0.4 }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value ?? 0), currency), 'Spend']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="total"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#0D9488' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Share Donut Chart */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="mb-4">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
              Category Share
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Distribution for {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categorySummary}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {categorySummary.map((entry, index) => (
                    <Cell
                      key={entry.category}
                      fill={CHART_PALETTE[index % CHART_PALETTE.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto pr-1">
            {categorySummary.slice(0, 6).map((cat, idx) => (
              <div key={cat.category} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: CHART_PALETTE[idx % CHART_PALETTE.length] }}
                  />
                  <span className="truncate">{cat.category}</span>
                </span>
                <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                  {cat.sharePct.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Grid Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Budget vs Actual Bar Chart */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="mb-4">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
              Budget vs Actual
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Category spend compared against configured limits
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetVsActualData} margin={{ top: 8, right: 12, left: 4, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={48}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                />
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Budget" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Actual" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 5 Merchants Bar Chart */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="mb-4">
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
              Top 5 Merchants
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Highest spend merchants in {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topMerchants}
                layout="vertical"
                margin={{ top: 8, right: 20, left: 16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94A3B8" strokeOpacity={0.2} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => formatCurrency(Number(v), currency, { compact: true })}
                />
                <YAxis
                  type="category"
                  dataKey="merchant"
                  width={110}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value ?? 0), currency), 'Total Spend']}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" fill="#2563EB" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Flags Alerts Summary & Reconciliation Status */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
                Active Flags &amp; Alerts ({flags.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Overspent categories, uncategorized entries, duplicates, and statistical outliers
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports', { reportsTab: 'flags' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
            >
              <span>Inspect All Flags</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {flags.length === 0 ? (
            <div className="py-6 text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>No anomalies or budget breaches detected for this period.</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 mt-2">
              {flags.slice(0, 5).map((flag) => (
                <button
                  key={flag.id}
                  type="button"
                  onClick={() => {
                    if (flag.type === 'overspent') {
                      onNavigate('budgets');
                    } else if (flag.type === 'uncategorized') {
                      onNavigate('register', { registerPreset: { status: 'uncategorized' } });
                    } else if (flag.type === 'duplicate') {
                      onNavigate('register', { registerPreset: { status: 'duplicate' } });
                    } else {
                      onNavigate('register', { registerPreset: { status: 'outlier' } });
                    }
                  }}
                  className="w-full py-2.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-lg transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 ${
                          flag.severity === 'red'
                            ? 'text-red-600 dark:text-red-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      />
                      <span className="truncate">{flag.title}</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 pl-6 truncate">
                      {flag.detail}
                    </div>
                  </div>
                  {flag.amount !== undefined && (
                    <span className="font-mono text-xs tabular-nums font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                      {formatCurrency(flag.amount, currency)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
              Reconciliation Integrity
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Register totals verified against imported batch and category summaries.
            </p>
            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">Import Ledger</span>
                <span
                  className={`font-medium ${
                    reconciliation.importMatched
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {reconciliation.importMatched
                    ? 'Matched'
                    : `Diff ${formatCurrency(reconciliation.importDifference, currency)}`}
                </span>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">Category Summary</span>
                <span
                  className={`font-medium ${
                    reconciliation.summaryMatched
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {reconciliation.summaryMatched
                    ? 'Matched'
                    : `Diff ${formatCurrency(reconciliation.summaryDifference, currency)}`}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-slate-600 dark:text-slate-300">All-Time Register</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                  {formatCurrency(reconciliation.registerTotal, currency)}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('reports', { reportsTab: 'summaries' })}
            className="mt-4 w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            View Pivot &amp; Summaries
          </button>
        </div>
      </div>
    </div>
  );
};
