import React, { useEffect, useState } from 'react';
import { Play, CheckCircle2, XCircle } from 'lucide-react';
import { runBuiltInTestSuite, TestCaseResult } from '../utils/testSuite';

export const TestsView: React.FC = () => {
  const [results, setResults] = useState<TestCaseResult[]>([]);
  const [lastRunAt, setLastRunAt] = useState<string>('');

  const executeTests = () => {
    const res = runBuiltInTestSuite();
    setResults(res);
    setLastRunAt(new Date().toLocaleTimeString());
  };

  useEffect(() => {
    executeTests();
  }, []);

  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = results.length - passedCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display font-bold text-2xl text-slate-900 dark:text-slate-50 tracking-tight">
            Built-In Verification Tests
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            In-browser unit &amp; integration checks for validation, rules, budgets, outliers, and reconciliation.
          </p>
        </div>

        <button
          type="button"
          onClick={executeTests}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-medium transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Play className="w-4 h-4" />
          <span>Run All Tests</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Assertions</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-50 mt-1">
            {results.length}
          </div>
          {lastRunAt && (
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Last executed at {lastRunAt}
            </div>
          )}
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Passed</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 mt-1">
            {passedCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {results.length > 0 ? `${Math.round((passedCount / results.length) * 100)}% pass rate` : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs text-slate-500 dark:text-slate-400">Failed</div>
          <div
            className={`font-mono text-2xl font-semibold tabular-nums mt-1 ${
              failedCount > 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-slate-50'
            }`}
          >
            {failedCount}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {failedCount === 0 ? 'All test suites green' : 'Action required'}
          </div>
        </div>
      </div>

      {/* Test Cases List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {results.map((tc) => (
          <div key={tc.id} className="p-5 flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {tc.passed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
                )}
                <h2 className="font-display font-semibold text-sm text-slate-900 dark:text-slate-100">
                  {tc.name}
                </h2>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400">{tc.category}</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {tc.durationMs.toFixed(2)} ms
                </span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span
                  className={`font-semibold ${
                    tc.passed
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {tc.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
            </div>

            <div className="pl-7.5 grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <div className="font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                  Expected
                </div>
                <div className="font-mono text-slate-800 dark:text-slate-200 break-words">
                  {tc.expected}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                <div className="font-medium text-slate-500 dark:text-slate-400 mb-0.5">
                  Actual
                </div>
                <div className="font-mono text-slate-800 dark:text-slate-200 break-words">
                  {tc.actual}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
