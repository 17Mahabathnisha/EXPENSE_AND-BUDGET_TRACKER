import React, { useRef, useState } from 'react';
import {
  Upload,
  Database,
  Trash2,
  AlertTriangle,
  FileSpreadsheet,
} from 'lucide-react';
import {
  CurrencyCode,
  ReconciliationResult,
  ValidationIssue,
} from '../types/finance';
import { parseSpreadsheetFile } from '../utils/excelExport';
import { RawRowInput } from '../utils/validation';
import { ReconciliationPanel } from './ReconciliationPanel';

interface ImportValidationViewProps {
  invalidRows: ValidationIssue[];
  currency: CurrencyCode;
  reconciliation: ReconciliationResult;
  validCount: number;
  onImportRows: (rows: RawRowInput[], mode: 'replace' | 'append') => void;
  onLoadSampleData: () => void;
  onClearLedger: () => void;
}

export const ImportValidationView: React.FC<ImportValidationViewProps> = ({
  invalidRows,
  currency,
  reconciliation,
  validCount,
  onImportRows,
  onLoadSampleData,
  onClearLedger,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const parsed = await parseSpreadsheetFile(file);
      onImportRows(parsed, importMode);
      setStatusMessage(
        `Automatically validated and processed ${parsed.length} rows from "${file.name}" (${importMode === 'replace' ? 'replaced ledger' : 'appended to ledger'}).`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to parse file.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
            Automated Import &amp; Validation
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Transactions are imported from CSV/XLSX files and validated automatically. Rejected rows are listed read-only for audit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onLoadSampleData();
              setErrorMessage(null);
              setStatusMessage('Loaded ~200 synthetic 6-month transactions and processed them automatically through validation and rules.');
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
                setStatusMessage('Cleared all imported transactions and validation records.');
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Data</span>
            </button>
          )}
        </div>
      </div>

      {/* Upload Dropzone & Mode Selector */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-200">
            <FileSpreadsheet className="w-4 h-4 text-teal-600" />
            <span>Spreadsheet Upload (.csv, .xlsx, .xls)</span>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setImportMode('replace')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                importMode === 'replace'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Replace Existing
            </button>
            <button
              type="button"
              onClick={() => setImportMode('append')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                importMode === 'append'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Append to Register
            </button>
          </div>
        </div>

        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          className="border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center bg-slate-50/70 dark:bg-slate-800/30"
        >
          <Upload className="w-7 h-7 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Drag and drop a CSV or Excel workbook here, or browse from disk
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Expected columns: Date, Description, Amount · Optional: Category, Merchant · Categorized automatically via Rules
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Choose File
          </button>
        </div>

        {statusMessage && (
          <div className="text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-4 py-2.5">
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-4 py-2.5">
            {errorMessage}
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
              Valid rows ({validCount}) are routed automatically to the read-only Register. Correct any rejected rows in your source file and re-import.
            </p>
          </div>
        </div>

        {invalidRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No rejected rows. All imported transactions passed validation, or no file has been imported yet.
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
