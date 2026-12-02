import React, { useMemo, useState } from 'react';
import { Search, ArrowUpDown, RotateCcw } from 'lucide-react';
import {
  CORE_CATEGORIES,
  CurrencyCode,
  RegisterFilterPreset,
  Transaction,
  UNCATEGORIZED,
} from '../types/finance';
import {
  findCategoryOutliers,
  findDuplicateTransactionIds,
} from '../utils/analytics';
import { formatCurrency } from '../utils/currency';

interface RegisterViewProps {
  transactions: Transaction[];
  knownCategories: string[];
  currency: CurrencyCode;
  filterPreset?: RegisterFilterPreset | null;
}

type SortKey = 'date' | 'description' | 'merchant' | 'category' | 'amount';

export const RegisterView: React.FC<RegisterViewProps> = ({
  transactions,
  knownCategories,
  currency,
  filterPreset,
}) => {
  const [search, setSearch] = useState(filterPreset?.search ?? '');
  const [categoryFilter, setCategoryFilter] = useState(filterPreset?.category ?? 'ALL');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'uncategorized' | 'duplicate' | 'outlier'
  >(filterPreset?.status ?? 'all');
  const [dateFrom, setDateFrom] = useState(filterPreset?.dateFrom ?? '');
  const [dateTo, setDateTo] = useState(filterPreset?.dateTo ?? '');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const duplicateIds = useMemo(
    () => findDuplicateTransactionIds(transactions),
    [transactions]
  );
  const outlierIds = useMemo(
    () => new Set(findCategoryOutliers(transactions).map((o) => o.transaction.id)),
    [transactions]
  );

  const categoryOptions = useMemo(
    () => Array.from(new Set([...CORE_CATEGORIES, ...knownCategories, UNCATEGORIZED])),
    [knownCategories]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const minVal = minAmount !== '' ? Number(minAmount) : null;
    const maxVal = maxAmount !== '' ? Number(maxAmount) : null;

    return transactions.filter((tx) => {
      if (q) {
        const hay = `${tx.description} ${tx.merchant} ${tx.category} ${tx.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) {
        return false;
      }
      if (dateFrom && tx.date < dateFrom) return false;
      if (dateTo && tx.date > dateTo) return false;
      if (minVal !== null && Number.isFinite(minVal) && tx.amount < minVal) return false;
      if (maxVal !== null && Number.isFinite(maxVal) && tx.amount > maxVal) return false;

      if (statusFilter === 'uncategorized' && tx.category !== UNCATEGORIZED) return false;
      if (statusFilter === 'duplicate' && !duplicateIds.has(tx.id)) return false;
      if (statusFilter === 'outlier' && !outlierIds.has(tx.id)) return false;

      return true;
    });
  }, [
    transactions,
    search,
    categoryFilter,
    dateFrom,
    dateTo,
    minAmount,
    maxAmount,
    statusFilter,
    duplicateIds,
    outlierIds,
  ]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amount') {
        cmp = a.amount - b.amount;
      } else {
        cmp = a[sortKey].localeCompare(b[sortKey]);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);
  const filteredTotal = filtered.reduce((s, t) => s + t.amount, 0);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'date' || key === 'amount' ? 'desc' : 'asc');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('ALL');
    setStatusFilter('all');
    setDateFrom('');
    setDateTo('');
    setMinAmount('');
    setMaxAmount('');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
          Expense Register (Read-Only)
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Showing {filtered.length} of {transactions.length} automated transactions · Filtered total:{' '}
          <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200">
            {formatCurrency(filteredTotal, currency)}
          </span>
        </p>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search description, merchant, category..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          >
            <option value="ALL">All Categories</option>
            {categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          >
            <option value="all">All Statuses</option>
            <option value="uncategorized">Uncategorized Only</option>
            <option value="duplicate">Potential Duplicates</option>
            <option value="outlier">Statistical Outliers</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Amount range:</span>
            <input
              type="number"
              value={minAmount}
              onChange={(e) => {
                setMinAmount(e.target.value);
                setPage(1);
              }}
              placeholder="Min"
              className="w-24 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
            <span className="text-slate-400">to</span>
            <input
              type="number"
              value={maxAmount}
              onChange={(e) => {
                setMaxAmount(e.target.value);
                setPage(1);
              }}
              placeholder="Max"
              className="w-24 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>
      </div>

      {/* Read-Only Data Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Date</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('description')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Description</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('merchant')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Merchant</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('category')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                  >
                    <span>Category</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-3">Status / Flags</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('amount')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white ml-auto"
                  >
                    <span>Amount</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    {transactions.length === 0
                      ? 'Transactions are loaded automatically from the built-in synthetic dataset, then validated, categorized by rules and reconciled. Go to Import to load data.'
                      : 'No transactions match the active filters.'}
                  </td>
                </tr>
              ) : (
                pageRows.map((tx) => {
                  const isDup = duplicateIds.has(tx.id);
                  const isOutlier = outlierIds.has(tx.id);
                  const isUncat = tx.category === UNCATEGORIZED;
                  const statusParts: string[] = [];
                  if (isOutlier) statusParts.push('Outlier');
                  if (isDup) statusParts.push('Duplicate');
                  if (isUncat) statusParts.push('Uncategorized');
                  const statusText = statusParts.length > 0 ? statusParts.join(' · ') : 'Valid';

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="py-2.5 px-3 text-slate-900 dark:text-slate-100 font-medium max-w-xs truncate">
                        {tx.description}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {tx.merchant}
                      </td>
                      <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            isUncat
                              ? 'text-amber-700 dark:text-amber-400 font-medium'
                              : 'text-slate-800 dark:text-slate-200 font-medium'
                          }
                        >
                          {tx.category}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                        <span
                          className={
                            isOutlier
                              ? 'text-red-600 dark:text-red-400 font-medium'
                              : isUncat || isDup
                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {statusText}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-sm tabular-nums font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {formatCurrency(tx.amount, currency)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span>
              Page {safePage} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
