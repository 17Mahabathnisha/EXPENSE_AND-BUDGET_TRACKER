import React, { useState } from 'react';
import {
  Database,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import {
  CurrencyCode,
  ReconciliationResult,
  ValidationIssue,
} from '../types/finance';
import { ReconciliationPanel } from './ReconciliationPanel';

interface ImportValidationViewProps {
  invalidRows: ValidationIssue[];
  currency: CurrencyCode;
  reconciliation: ReconciliationResult;
  validCount: number;
  onLoadSampleData: () => void;
  onClearLedger: () => void;
}

export const ImportValidationView: React.FC<ImportValidationViewProps> = ({
  invalidRows,
  currency,
  reconciliation,
  validCount,
  onLoadSampleData,
  onClearLedger,
}) => {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
            Automated Import &amp; Validation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Data is loaded from the built-in synthetic dataset and validated automatically. Rejected rows are listed read-only for audit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onLoadSampleData();
              setStatusMessage('Loaded ~200 synthetic 6-month transactions from the built-in dataset and processed them automatically through validation and rules.');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Database className="w-4 h-4" />
            <span>Load Synthetic Sample Data</span>
          </button>

          {(validCount > 0 || invalidRows.length > 0) && (
            <button
              type="button"
              onClick={() => {
                onClearLedger();
                setStatusMessage('Cleared all synthetic transactions and validation records.');
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Synthetic Dataset Info & Status */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
          <Database className="w-4 h-4 text-teal-600" />
          <span>Built-In Synthetic Dataset Source</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Data is loaded from the built-in synthetic dataset (~200 transactions across 6 months with deliberate validation errors, duplicates, outliers, and uncategorized entries). Valid rows move automatically to the read-only Register, while invalid rows appear in the Validation Report below.
        </p>

        {statusMessage && (
          <div className="text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-4 py-2.5">
            {statusMessage}
          </div>
        )}
      </div>

      {/* Reconciliation Panel */}
      <ReconciliationPanel reconciliation={reconciliation} currency={currency} />

      {/* Read-Only Validation Report Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-semibold text-base text-slate-900 dark:text-slate-100">
              Validation Report ({invalidRows.length} rejected {invalidRows.length === 1 ? 'row' : 'rows'})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Valid rows ({validCount}) are routed automatically to the read-only Register. Rejected rows from the built-in synthetic dataset are shown below for audit.
            </p>
          </div>
        </div>

        {invalidRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No rejected rows. Click &ldquo;Load Synthetic Sample Data&rdquo; to populate and validate the built-in synthetic dataset.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4 w-20">Row #</th>
                  <th className="py-3 px-3">Raw Date</th>
                  <th className="py-3 px-3">Raw Description</th>
                  <th className="py-3 px-3 text-right">Raw Amount</th>
                  <th className="py-3 px-3">Raw Category</th>
                  <th className="py-3 px-3">Raw Merchant</th>
                  <th className="py-3 px-4">Rejection Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {invalidRows.map((issue) => (
                  <tr
                    key={issue.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 align-top"
                  >
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      #{issue.rowNumber}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {issue.rawDate || '—'}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-900 dark:text-slate-100">
                      {issue.rawDescription || '—'}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-right tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {issue.rawAmount || '—'}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">
                      {issue.rawCategory || '—'}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">
                      {issue.rawMerchant || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-red-700 dark:text-red-400">
                      <div className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{issue.reasons.join(' · ')}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
