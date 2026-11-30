import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';
import { CurrencyCode, ReconciliationResult } from '../types/finance';
import { formatCurrency } from '../utils/currency';

interface ReconciliationPanelProps {
  reconciliation: ReconciliationResult;
  currency: CurrencyCode;
  compact?: boolean;
}

export const ReconciliationPanel: React.FC<ReconciliationPanelProps> = ({
  reconciliation,
  currency,
  compact = false,
}) => {
  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
        compact ? 'p-4' : 'p-5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <h3 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
          Financial Reconciliation Check
        </h3>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Automated ledger integrity verification
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
        {/* Check 1: Imported = Valid + Rejected */}
        <div className="flex items-start justify-between gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Imported = Valid + Rejected
            </div>
            <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {formatCurrency(reconciliation.importedTotal, currency)} ={' '}
              {formatCurrency(reconciliation.validTotal, currency)} +{' '}
              {formatCurrency(reconciliation.rejectedTotal, currency)}
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-1.5 text-xs font-semibold">
            {reconciliation.importMatched ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Matched</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  Mismatch ({formatCurrency(reconciliation.importDifference, currency)})
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Check 2: Category Summary = Register Total */}
        <div className="flex items-start justify-between gap-3 p-3.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Category Summary = Register Total
            </div>
            <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {formatCurrency(reconciliation.categorySummaryTotal, currency)} ={' '}
              {formatCurrency(reconciliation.registerTotal, currency)}
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-1.5 text-xs font-semibold">
            {reconciliation.summaryMatched ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Matched</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  Mismatch ({formatCurrency(reconciliation.summaryDifference, currency)})
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
