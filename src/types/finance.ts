export type NavSection =
  | 'dashboard'
  | 'import'
  | 'register'
  | 'rules'
  | 'budgets'
  | 'reports'
  | 'tests'
  | 'about';

export type ReportsSubTab = 'monthly' | 'summaries' | 'flags';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY';

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  locale: string;
  label: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  USD: { code: 'USD', symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { code: 'EUR', symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { code: 'GBP', symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
  JPY: { code: 'JPY', symbol: '¥', locale: 'ja-JP', label: 'JPY (¥)' },
};

export const CORE_CATEGORIES = [
  'Groceries',
  'Rent',
  'Utilities',
  'Transport',
  'Dining',
  'Entertainment',
  'Health',
  'Shopping',
  'Subscriptions',
] as const;

export const UNCATEGORIZED = 'Uncategorized';

export type RuleMatchType = 'contains' | 'startsWith' | 'regex';

export interface CategorizationRule {
  id: string;
  pattern: string;
  matchType: RuleMatchType;
  category: string;
  priority: number; // Lower number = higher priority (1 runs before 2)
  enabled: boolean;
}

export interface Transaction {
  id: string;
  rowNumber: number;
  date: string; // Normalized YYYY-MM-DD
  description: string;
  merchant: string;
  amount: number; // Always > 0
  category: string;
  source: 'import';
  importedNumericAmount: number;
}

export interface ValidationIssue {
  id: string;
  rowNumber: number;
  rawDate: string;
  rawDescription: string;
  rawAmount: string;
  rawCategory: string;
  rawMerchant: string;
  reasons: string[];
  originalNumericAmount: number;
}

export interface ImportLedgerSummary {
  totalImportedRows: number;
  importedTotal: number;
  validImportedCount: number;
  validImportedTotal: number;
  rejectedCount: number;
  rejectedTotal: number;
}

export interface BudgetLimit {
  category: string;
  monthlyLimit: number;
}

export type BudgetStatusLevel = 'green' | 'amber' | 'red';

export interface BudgetRow {
  category: string;
  budget: number;
  actual: number;
  remaining: number;
  utilizationPct: number;
  status: BudgetStatusLevel;
  statusLabel: string;
}

export type FlagType = 'overspent' | 'uncategorized' | 'duplicate' | 'outlier';

export interface FlagItem {
  id: string;
  type: FlagType;
  severity: 'red' | 'amber';
  title: string;
  detail: string;
  category?: string;
  transactionId?: string;
  month?: string;
  amount?: number;
}

export interface CategorySummaryRow {
  category: string;
  count: number;
  total: number;
  sharePct: number;
  average: number;
}

export interface PeriodSummaryRow {
  period: string;
  count: number;
  total: number;
}

export interface PivotTableData {
  months: string[];
  categories: string[];
  cells: Record<string, Record<string, number>>; // category -> month -> amount
  rowTotals: Record<string, number>;
  colTotals: Record<string, number>;
  grandTotal: number;
}

export interface ReconciliationResult {
  importedTotal: number;
  validTotal: number;
  rejectedTotal: number;
  importDifference: number;
  importMatched: boolean;
  categorySummaryTotal: number;
  registerTotal: number;
  summaryDifference: number;
  summaryMatched: boolean;
}

export interface ProjectMetadata {
  projectId: string;
  teamId: string;
  company: string;
  college: string;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  currency: CurrencyCode;
}

export interface RegisterFilterPreset {
  search?: string;
  category?: string;
  status?: 'all' | 'uncategorized' | 'duplicate' | 'outlier';
  dateFrom?: string;
  dateTo?: string;
}
