import {
  AppSettings,
  BudgetLimit,
  CategorizationRule,
  ProjectMetadata,
  Transaction,
  ValidationIssue,
} from '../types/finance';
import { DEFAULT_BUDGETS } from './budgeting';
import { DEFAULT_RULES } from './categorization';

const LEGACY_PROJECT_KEY = 'ebt_project_v1';

const KEYS = {
  transactions: 'ebt_transactions_v1',
  invalidRows: 'ebt_invalid_rows_v1',
  importTotals: 'ebt_import_totals_v1',
  rules: 'ebt_rules_v1',
  budgets: 'ebt_budgets_v1',
  settings: 'ebt_settings_v1',
  project: 'ebt_project_v2',
};

export interface StoredImportTotals {
  importedTotal: number;
  validImportedTotal: number;
  rejectedTotal: number;
}

export const DEFAULT_PROJECT_METADATA: ProjectMetadata = {
  projectId: 'DIT-P12',
  teamId: 'T12',
  company: 'Define InfoTech Pvt Ltd',
  college: 'Kalaignar Karunanidhi Government Arts College for Women (Autonomous)',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  currency: 'INR',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors cleanly
  }
}

function loadValidatedProject(): ProjectMetadata {
  try {
    if (localStorage.getItem(LEGACY_PROJECT_KEY)) {
      localStorage.removeItem(LEGACY_PROJECT_KEY);
    }
    const raw = localStorage.getItem(KEYS.project);
    if (!raw) {
      safeWrite(KEYS.project, DEFAULT_PROJECT_METADATA);
      return DEFAULT_PROJECT_METADATA;
    }
    const parsed = JSON.parse(raw) as Partial<ProjectMetadata> & Record<string, unknown>;
    const hasAllRequired =
      typeof parsed.projectId === 'string' &&
      parsed.projectId.trim() !== '' &&
      typeof parsed.teamId === 'string' &&
      parsed.teamId.trim() !== '' &&
      typeof parsed.company === 'string' &&
      parsed.company.trim() !== '' &&
      typeof parsed.college === 'string' &&
      parsed.college.trim() !== '';

    const hasLegacyFields =
      'teamName' in parsed ||
      'guide' in parsed ||
      'members' in parsed ||
      'organization' in parsed ||
      'projectTitle' in parsed;

    if (!hasAllRequired || hasLegacyFields) {
      safeWrite(KEYS.project, DEFAULT_PROJECT_METADATA);
      return DEFAULT_PROJECT_METADATA;
    }

    return {
      projectId: parsed.projectId!,
      teamId: parsed.teamId!,
      company: parsed.company!,
      college: parsed.college!,
    };
  } catch {
    safeWrite(KEYS.project, DEFAULT_PROJECT_METADATA);
    return DEFAULT_PROJECT_METADATA;
  }
}

export const storage = {
  loadTransactions: (): Transaction[] => safeRead(KEYS.transactions, []),
  saveTransactions: (txs: Transaction[]) => safeWrite(KEYS.transactions, txs),

  loadInvalidRows: (): ValidationIssue[] => safeRead(KEYS.invalidRows, []),
  saveInvalidRows: (rows: ValidationIssue[]) => safeWrite(KEYS.invalidRows, rows),

  loadImportTotals: (): StoredImportTotals =>
    safeRead(KEYS.importTotals, {
      importedTotal: 0,
      validImportedTotal: 0,
      rejectedTotal: 0,
    }),
  saveImportTotals: (totals: StoredImportTotals) => safeWrite(KEYS.importTotals, totals),

  loadRules: (): CategorizationRule[] => safeRead(KEYS.rules, DEFAULT_RULES),
  saveRules: (rules: CategorizationRule[]) => safeWrite(KEYS.rules, rules),

  loadBudgets: (): BudgetLimit[] => safeRead(KEYS.budgets, DEFAULT_BUDGETS),
  saveBudgets: (budgets: BudgetLimit[]) => safeWrite(KEYS.budgets, budgets),

  loadSettings: (): AppSettings => safeRead(KEYS.settings, DEFAULT_SETTINGS),
  saveSettings: (settings: AppSettings) => safeWrite(KEYS.settings, settings),

  loadProject: (): ProjectMetadata => loadValidatedProject(),
  saveProject: (project: ProjectMetadata) => safeWrite(KEYS.project, project),

  clearLedger: () => {
    safeWrite(KEYS.transactions, []);
    safeWrite(KEYS.invalidRows, []);
    safeWrite(KEYS.importTotals, {
      importedTotal: 0,
      validImportedTotal: 0,
      rejectedTotal: 0,
    });
  },
};
