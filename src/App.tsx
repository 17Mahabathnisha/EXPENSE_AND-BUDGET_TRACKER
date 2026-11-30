/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  AppSettings,
  BudgetLimit,
  CategorizationRule,
  CORE_CATEGORIES,
  CurrencyCode,
  NavSection,
  ProjectMetadata,
  RegisterFilterPreset,
  ReportsSubTab,
  Transaction,
  ValidationIssue,
} from './types/finance';
import {
  computeReconciliation,
  detectAllFlags,
  getAvailableMonths,
} from './utils/analytics';
import { applyRulesToTransactions } from './utils/categorization';
import { generateSyntheticDataset } from './utils/sampleData';
import { storage, StoredImportTotals } from './utils/storage';
import {
  RawRowInput,
  round2,
  validateAndProcessRows,
} from './utils/validation';

import { BrandLogo } from './components/BrandLogo';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { ImportValidationView } from './components/ImportValidationView';
import { RegisterView } from './components/RegisterView';
import { RulesView } from './components/RulesView';
import { BudgetsView } from './components/BudgetsView';
import { ReportsView } from './components/ReportsView';
import { TestsView } from './components/TestsView';
import { AboutView } from './components/AboutView';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [reportsTab, setReportsTab] = useState<ReportsSubTab>('monthly');
  const [registerPreset, setRegisterPreset] = useState<RegisterFilterPreset | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    storage.loadTransactions()
  );
  const [invalidRows, setInvalidRows] = useState<ValidationIssue[]>(() =>
    storage.loadInvalidRows()
  );
  const [importTotals, setImportTotals] = useState<StoredImportTotals>(() =>
    storage.loadImportTotals()
  );
  const [rules, setRules] = useState<CategorizationRule[]>(() => storage.loadRules());
  const [budgets, setBudgets] = useState<BudgetLimit[]>(() => storage.loadBudgets());
  const [settings, setSettings] = useState<AppSettings>(() => storage.loadSettings());
  const [project, setProject] = useState<ProjectMetadata>(() => storage.loadProject());

  const availableMonths = useMemo(
    () => getAvailableMonths(transactions),
    [transactions]
  );

  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const months = getAvailableMonths(storage.loadTransactions());
    return months.length > 0 ? months[months.length - 1] : 'ALL';
  });

  // Keep selectedMonth valid when dataset changes
  useEffect(() => {
    if (selectedMonth !== 'ALL' && !availableMonths.includes(selectedMonth)) {
      setSelectedMonth(
        availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : 'ALL'
      );
    }
  }, [availableMonths, selectedMonth]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    storage.saveSettings(settings);
  }, [settings]);

  // Persist domain data to localStorage
  useEffect(() => {
    storage.saveTransactions(transactions);
  }, [transactions]);

  useEffect(() => {
    storage.saveInvalidRows(invalidRows);
  }, [invalidRows]);

  useEffect(() => {
    storage.saveImportTotals(importTotals);
  }, [importTotals]);

  useEffect(() => {
    storage.saveRules(rules);
  }, [rules]);

  useEffect(() => {
    storage.saveBudgets(budgets);
  }, [budgets]);

  useEffect(() => {
    storage.saveProject(project);
  }, [project]);

  const knownCategories = useMemo(
    () => Array.from(new Set([...CORE_CATEGORIES, ...budgets.map((b) => b.category)])),
    [budgets]
  );

  const reconciliation = useMemo(
    () =>
      computeReconciliation(
        transactions,
        importTotals.importedTotal,
        importTotals.validImportedTotal,
        importTotals.rejectedTotal
      ),
    [transactions, importTotals]
  );

  const allFlags = useMemo(
    () => detectAllFlags(transactions, budgets, selectedMonth),
    [transactions, budgets, selectedMonth]
  );

  const handleImportRows = (rawRows: RawRowInput[], mode: 'replace' | 'append') => {
    const result = validateAndProcessRows(rawRows, rules, knownCategories);

    if (mode === 'replace') {
      setTransactions(result.validTransactions);
      setInvalidRows(result.invalidRows);
      setImportTotals({
        importedTotal: result.importedTotal,
        validImportedTotal: result.validTotal,
        rejectedTotal: result.rejectedTotal,
      });
      const nextMonths = getAvailableMonths(result.validTransactions);
      setSelectedMonth(nextMonths.length > 0 ? nextMonths[nextMonths.length - 1] : 'ALL');
    } else {
      setTransactions((prev) => [...prev, ...result.validTransactions]);
      setInvalidRows((prev) => [...prev, ...result.invalidRows]);
      setImportTotals((prev) => ({
        importedTotal: round2(prev.importedTotal + result.importedTotal),
        validImportedTotal: round2(prev.validImportedTotal + result.validTotal),
        rejectedTotal: round2(prev.rejectedTotal + result.rejectedTotal),
      }));
    }
  };

  const handleLoadSampleData = () => {
    const sampleRows = generateSyntheticDataset();
    handleImportRows(sampleRows, 'replace');
  };

  const handleClearLedger = () => {
    setTransactions([]);
    setInvalidRows([]);
    setImportTotals({
      importedTotal: 0,
      validImportedTotal: 0,
      rejectedTotal: 0,
    });
    setSelectedMonth('ALL');
    storage.clearLedger();
  };

  const handleApplyRules = (onlyUncategorized: boolean): number => {
    const { updated, changedCount } = applyRulesToTransactions(
      transactions,
      rules,
      onlyUncategorized
    );
    setTransactions(updated);
    return changedCount;
  };

  const handleNavigate = (
    section: NavSection,
    options?: { reportsTab?: ReportsSubTab; registerPreset?: RegisterFilterPreset }
  ) => {
    if (options?.reportsTab) {
      setReportsTab(options.reportsTab);
    }
    if (options?.registerPreset) {
      setRegisterPreset(options.registerPreset);
    } else if (section !== 'register') {
      setRegisterPreset(null);
    }
    setActiveSection(section);
  };

  const uncategorizedCount = transactions.filter(
    (t) => t.category === 'Uncategorized'
  ).length;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={(sec) => handleNavigate(sec)}
        theme={settings.theme}
        onToggleTheme={() =>
          setSettings((s) => ({ ...s, theme: s.theme === 'dark' ? 'light' : 'dark' }))
        }
        currency={settings.currency}
        onChangeCurrency={(currency: CurrencyCode) =>
          setSettings((s) => ({ ...s, currency }))
        }
        mobileMenuOpen={mobileMenuOpen}
        onSetMobileMenuOpen={setMobileMenuOpen}
        invalidCount={invalidRows.length}
        flagCount={allFlags.length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-20 lg:pb-8 max-w-7xl w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              transactions={transactions}
              budgets={budgets}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              onChangeMonth={setSelectedMonth}
              currency={settings.currency}
              reconciliation={reconciliation}
              onNavigate={handleNavigate}
              onLoadSampleData={handleLoadSampleData}
            />
          )}

          {activeSection === 'import' && (
            <ImportValidationView
              invalidRows={invalidRows}
              currency={settings.currency}
              reconciliation={reconciliation}
              validCount={transactions.length}
              onImportRows={handleImportRows}
              onLoadSampleData={handleLoadSampleData}
              onClearLedger={handleClearLedger}
            />
          )}

          {activeSection === 'register' && (
            <RegisterView
              key={JSON.stringify(registerPreset ?? {})}
              transactions={transactions}
              knownCategories={knownCategories}
              currency={settings.currency}
              filterPreset={registerPreset}
            />
          )}

          {activeSection === 'rules' && (
            <RulesView
              rules={rules}
              knownCategories={knownCategories}
              uncategorizedCount={uncategorizedCount}
              onChangeRules={setRules}
              onApplyRules={handleApplyRules}
            />
          )}

          {activeSection === 'budgets' && (
            <BudgetsView
              transactions={transactions}
              budgets={budgets}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              onChangeMonth={setSelectedMonth}
              onUpdateBudgets={setBudgets}
              currency={settings.currency}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsView
              activeTab={reportsTab}
              onChangeTab={setReportsTab}
              transactions={transactions}
              budgets={budgets}
              selectedMonth={selectedMonth}
              availableMonths={availableMonths}
              onChangeMonth={setSelectedMonth}
              currency={settings.currency}
              project={project}
              reconciliation={reconciliation}
              onNavigate={handleNavigate}
            />
          )}

          {activeSection === 'tests' && <TestsView />}

          {activeSection === 'about' && (
            <AboutView project={project} onSaveProject={setProject} />
          )}
        </main>

        <footer className="no-print border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 dark:text-slate-400 mb-14 lg:mb-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2">
              <BrandLogo size={20} />
              <span>
                © 2026 {project.company} | Project ID: {project.projectId} | Team ID: {project.teamId} | Expense and Budget Tracker
              </span>
            </span>
            <span>{project.college}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
