import { CategorizationRule, Transaction, UNCATEGORIZED } from '../types/finance';
import {
  computeReconciliation,
  detectAllFlags,
  findCategoryOutliers,
} from './analytics';
import {
  computeBudgetOverview,
  computeBudgetTable,
  computeRemainingVariance,
  DEFAULT_BUDGETS,
  getBudgetStatusLevel,
} from './budgeting';
import * as categorizationModule from './categorization';
import * as excelExportModule from './excelExport';
import { generateSyntheticDataset } from './sampleData';
import * as validationModule from './validation';

const { applyRulesToTransactions, categorizeDescription, DEFAULT_RULES } = categorizationModule;
const { normalizeDate, parseNumericAmount, round2, validateAndProcessRows } = validationModule;

export interface TestCaseResult {
  id: string;
  name: string;
  category: string;
  passed: boolean;
  expected: string;
  actual: string;
  durationMs: number;
}

function runCase(
  id: string,
  name: string,
  category: string,
  fn: () => { passed: boolean; expected: string; actual: string }
): TestCaseResult {
  const start = performance.now();
  try {
    const res = fn();
    return {
      id,
      name,
      category,
      passed: res.passed,
      expected: res.expected,
      actual: res.actual,
      durationMs: Math.round((performance.now() - start) * 100) / 100,
    };
  } catch (err) {
    return {
      id,
      name,
      category,
      passed: false,
      expected: 'No uncaught exception',
      actual: err instanceof Error ? err.message : String(err),
      durationMs: Math.round((performance.now() - start) * 100) / 100,
    };
  }
}

export function runBuiltInTestSuite(): TestCaseResult[] {
  return [
    runCase(
      'test-date-validation',
      'Date Validation (ISO, DMY, Invalid Calendar & Empty)',
      'Validation',
      () => {
        const validIso = normalizeDate('2026-11-15');
        const validDmy = normalizeDate('15/11/2026');
        const invalidMonth = normalizeDate('2026-13-45');
        const invalidLeap = normalizeDate('2026-02-29');
        const invalidText = normalizeDate('not-a-date');
        const empty = normalizeDate('');

        const passed =
          validIso.valid &&
          validIso.isoDate === '2026-11-15' &&
          validDmy.valid &&
          validDmy.isoDate === '2026-11-15' &&
          !invalidMonth.valid &&
          !invalidLeap.valid &&
          !invalidText.valid &&
          !empty.valid;

        return {
          passed,
          expected: 'ISO/DMY valid -> 2026-11-15; 2026-13-45, 2026-02-29, text, empty -> rejected',
          actual: `validIso=${validIso.valid}(${validIso.isoDate}), validDmy=${validDmy.valid}, invalidMonth=${invalidMonth.valid}, invalidLeap=${invalidLeap.valid}, text=${invalidText.valid}, empty=${empty.valid}`,
        };
      }
    ),

    runCase(
      'test-amount-rejection',
      'Negative, Zero & Non-Numeric Amount Rejection',
      'Validation',
      () => {
        const neg = parseNumericAmount(-450);
        const zero = parseNumericAmount(0);
        const nonNum = parseNumericAmount('N/A');
        const currencyStr = parseNumericAmount('₹1,250.50');

        const passed =
          !neg.validPositive &&
          neg.isNumeric &&
          neg.value === -450 &&
          !zero.validPositive &&
          !nonNum.validPositive &&
          !nonNum.isNumeric &&
          currencyStr.validPositive &&
          currencyStr.value === 1250.5;

        return {
          passed,
          expected: '-450 & 0 & "N/A" rejected; "₹1,250.50" accepted as 1250.5',
          actual: `neg=${neg.validPositive}(${neg.value}), zero=${zero.validPositive}, nonNum=${nonNum.validPositive}, formatted=${currencyStr.validPositive}(${currencyStr.value})`,
        };
      }
    ),

    runCase(
      'test-rule-priority',
      'Rule Priority Ordering (Lower Priority Number Wins)',
      'Categorization',
      () => {
        const rules: CategorizationRule[] = [
          { id: 'r-low', pattern: 'Amazon', matchType: 'contains', category: 'Shopping', priority: 5, enabled: true },
          { id: 'r-high', pattern: 'Amazon Prime Video', matchType: 'startsWith', category: 'Subscriptions', priority: 1, enabled: true },
          { id: 'r-disabled', pattern: 'Amazon Prime Video', matchType: 'contains', category: 'Entertainment', priority: 0, enabled: false },
        ];

        const matched = categorizeDescription('Amazon Prime Video Monthly', 'Amazon', rules);
        const passed = matched === 'Subscriptions';

        return {
          passed,
          expected: 'Category = "Subscriptions" (priority 1 beats priority 5, disabled priority 0 ignored)',
          actual: `Category = "${matched}"`,
        };
      }
    ),

    runCase(
      'test-uncategorized-detection',
      'Uncategorized Row Detection & Flagging',
      'Categorization & Flags',
      () => {
        const rules: CategorizationRule[] = [
          { id: 'r1', pattern: 'Swiggy', matchType: 'contains', category: 'Dining', priority: 1, enabled: true },
        ];
        const batch = validateAndProcessRows(
          [
            { rowNumber: 1, date: '2026-11-05', description: 'Swiggy Order', amount: 450 },
            { rowNumber: 2, date: '2026-11-06', description: 'Local Tailor Stitch', amount: 650 },
          ],
          rules
        );

        const uncatTx = batch.validTransactions.find((t) => t.rowNumber === 2);
        const flags = detectAllFlags(batch.validTransactions, [], '2026-11');
        const uncatFlags = flags.filter((f) => f.type === 'uncategorized');

        const passed =
          uncatTx?.category === UNCATEGORIZED &&
          uncatFlags.length === 1 &&
          uncatFlags[0].transactionId === uncatTx.id;

        return {
          passed,
          expected: 'Row 2 assigned "Uncategorized" and flagged once in Alerts',
          actual: `Row2=${uncatTx?.category}, Uncategorized flags=${uncatFlags.length}`,
        };
      }
    ),

    runCase(
      'test-budget-thresholds',
      'Budget Thresholds (105% = Red, 85% = Amber, 60% = Green)',
      'Budgeting',
      () => {
        const txs: Transaction[] = [
          { id: 't1', rowNumber: 1, date: '2026-11-01', description: 'Dining Out', merchant: 'Zomato', amount: 1050, category: 'Dining', source: 'import', importedNumericAmount: 1050 },
          { id: 't2', rowNumber: 2, date: '2026-11-02', description: 'Groceries', merchant: 'BigBasket', amount: 850, category: 'Groceries', source: 'import', importedNumericAmount: 850 },
          { id: 't3', rowNumber: 3, date: '2026-11-03', description: 'Uber', merchant: 'Uber', amount: 600, category: 'Transport', source: 'import', importedNumericAmount: 600 },
        ];
        const rows = computeBudgetTable(
          txs,
          [
            { category: 'Dining', monthlyLimit: 1000 },
            { category: 'Groceries', monthlyLimit: 1000 },
            { category: 'Transport', monthlyLimit: 1000 },
          ],
          '2026-11'
        );

        const dining = rows.find((r) => r.category === 'Dining');
        const groceries = rows.find((r) => r.category === 'Groceries');
        const transport = rows.find((r) => r.category === 'Transport');
        const direct105 = getBudgetStatusLevel(105);

        const passed =
          dining?.utilizationPct === 105 &&
          dining?.status === 'red' &&
          direct105.status === 'red' &&
          groceries?.status === 'amber' &&
          transport?.status === 'green';

        return {
          passed,
          expected: '105% -> red (Over Budget), 85% -> amber (Near Limit), 60% -> green (On Track)',
          actual: `105%=${dining?.status}(${dining?.statusLabel}), 85%=${groceries?.status}, 60%=${transport?.status}`,
        };
      }
    ),

    runCase(
      'test-remaining-never-negative',
      'Remaining / Over Display (Never Negative: Over = 158 Red, Under = 2000)',
      'Budgeting',
      () => {
        const overVariance = computeRemainingVariance(5000, 5158);
        const underVariance = computeRemainingVariance(5000, 3000);
        const txs: Transaction[] = [
          { id: 'ov1', rowNumber: 1, date: '2026-11-01', description: 'Transport Pass', merchant: 'Uber', amount: 5158, category: 'Transport', source: 'import', importedNumericAmount: 5158 },
        ];
        const rows = computeBudgetTable(
          txs,
          [{ category: 'Transport', monthlyLimit: 5000 }],
          '2026-11'
        );
        const transportRow = rows[0];
        const passed =
          overVariance.amount === 158 &&
          overVariance.isOver === true &&
          overVariance.label === 'Over' &&
          transportRow?.status === 'red' &&
          underVariance.amount === 2000 &&
          underVariance.isOver === false &&
          underVariance.label === 'Remaining';

        return {
          passed,
          expected: 'Budget 5000 / Actual 5158 -> amount=158, isOver=true, status=red; Budget 5000 / Actual 3000 -> amount=2000, isOver=false',
          actual: `Over=(${overVariance.amount}, isOver=${overVariance.isOver}, status=${transportRow?.status}), Under=(${underVariance.amount}, isOver=${underVariance.isOver})`,
        };
      }
    ),

    runCase(
      'test-outlier-detection',
      'Statistical Outlier Detection (> mean + 2 * stdDev per category)',
      'Analytics & Flags',
      () => {
        const txs: Transaction[] = [
          { id: 'g1', rowNumber: 1, date: '2026-11-01', description: 'G1', merchant: 'M', amount: 950, category: 'Groceries', source: 'import', importedNumericAmount: 950 },
          { id: 'g2', rowNumber: 2, date: '2026-11-02', description: 'G2', merchant: 'M', amount: 1000, category: 'Groceries', source: 'import', importedNumericAmount: 1000 },
          { id: 'g3', rowNumber: 3, date: '2026-11-03', description: 'G3', merchant: 'M', amount: 1050, category: 'Groceries', source: 'import', importedNumericAmount: 1050 },
          { id: 'g4', rowNumber: 4, date: '2026-11-04', description: 'G4', merchant: 'M', amount: 980, category: 'Groceries', source: 'import', importedNumericAmount: 980 },
          { id: 'g5', rowNumber: 5, date: '2026-11-05', description: 'G5', merchant: 'M', amount: 1020, category: 'Groceries', source: 'import', importedNumericAmount: 1020 },
          { id: 'g6', rowNumber: 6, date: '2026-11-06', description: 'G6', merchant: 'M', amount: 1010, category: 'Groceries', source: 'import', importedNumericAmount: 1010 },
          { id: 'g7', rowNumber: 7, date: '2026-11-07', description: 'G7', merchant: 'M', amount: 990, category: 'Groceries', source: 'import', importedNumericAmount: 990 },
          { id: 'g8', rowNumber: 8, date: '2026-11-08', description: 'Bulk Spike', merchant: 'M', amount: 15000, category: 'Groceries', source: 'import', importedNumericAmount: 15000 },
        ];

        const outliers = findCategoryOutliers(txs);
        const passed = outliers.length === 1 && outliers[0].transaction.id === 'g8';

        return {
          passed,
          expected: '1 outlier detected (id=g8, amount=15000 > mean + 2σ)',
          actual: `Detected ${outliers.length} outlier(s): ${outliers.map((o) => `${o.transaction.id}(${o.transaction.amount} > ${o.threshold})`).join(', ')}`,
        };
      }
    ),

    runCase(
      'test-reconciliation',
      'Reconciliation Totals (Imported = Valid + Rejected; Category Summary = Register)',
      'Reconciliation',
      () => {
        const batch = validateAndProcessRows(
          [
            { rowNumber: 1, date: '2026-11-01', description: 'BigBasket', amount: 1200 },
            { rowNumber: 2, date: '2026-11-02', description: 'Swiggy', amount: 800 },
            { rowNumber: 3, date: '2026-11-03', description: 'Refund Error', amount: -300 },
            { rowNumber: 4, date: 'invalid-date', description: 'Uber', amount: 450 },
            { rowNumber: 5, date: '2026-11-05', description: 'Broken', amount: 'abc' },
          ],
          []
        );

        const recMatch = computeReconciliation(
          batch.validTransactions,
          batch.importedTotal,
          batch.validTotal,
          batch.rejectedTotal
        );

        const recMismatch = computeReconciliation(
          batch.validTransactions,
          batch.importedTotal + 100,
          batch.validTotal,
          batch.rejectedTotal
        );

        const passed =
          recMatch.importMatched &&
          recMatch.summaryMatched &&
          recMatch.importedTotal === 2150 &&
          recMatch.validTotal === 2000 &&
          recMatch.rejectedTotal === 150 &&
          !recMismatch.importMatched &&
          recMismatch.importDifference === 100;

        return {
          passed,
          expected: 'Imported(2150) = Valid(2000) + Rejected(150); CategorySummary(2000) = Register(2000); +100 discrepancy flagged',
          actual: `Matched=${recMatch.importMatched && recMatch.summaryMatched}, Imp=${recMatch.importedTotal}, Val=${recMatch.validTotal}, Rej=${recMatch.rejectedTotal}, DiffCheck=${recMismatch.importDifference}`,
        };
      }
    ),

    runCase(
      'test-budgets-dashboard-register-totals',
      'Cross-View Total Equality (Budgets Total = Dashboard Total = Register Total)',
      'Reconciliation',
      () => {
        const sample = generateSyntheticDataset();
        const batch = validateAndProcessRows(sample, DEFAULT_RULES);
        const txs = batch.validTransactions;

        // Check both ALL months and a specific month with uncategorized transactions (2026-11)
        const budgetAll = computeBudgetOverview(txs, DEFAULT_BUDGETS, 'ALL');
        const dashboardAll = round2(txs.reduce((s, t) => s + t.amount, 0));
        const registerAll = round2(txs.reduce((s, t) => s + t.amount, 0));

        const month = '2026-11';
        const budgetMonth = computeBudgetOverview(txs, DEFAULT_BUDGETS, month);
        const monthTxs = txs.filter((t) => t.date.startsWith(month));
        const dashboardMonth = round2(monthTxs.reduce((s, t) => s + t.amount, 0));
        const registerMonth = round2(monthTxs.reduce((s, t) => s + t.amount, 0));

        const sumBudgetRowsPlusUncatMonth = round2(
          budgetMonth.rows.reduce((s, r) => s + r.actual, 0) + budgetMonth.uncategorizedActual
        );

        const passed =
          budgetMonth.uncategorizedActual > 0 &&
          Math.abs(budgetAll.totalActualAllTransactions - dashboardAll) < 0.01 &&
          Math.abs(dashboardAll - registerAll) < 0.01 &&
          Math.abs(budgetMonth.totalActualAllTransactions - dashboardMonth) < 0.01 &&
          Math.abs(dashboardMonth - registerMonth) < 0.01 &&
          Math.abs(sumBudgetRowsPlusUncatMonth - budgetMonth.totalActualAllTransactions) < 0.01;

        return {
          passed,
          expected: 'ALL & 2026-11: Budgets total (incl. Uncategorized) = Dashboard total = Register total',
          actual: `ALL: B=${budgetAll.totalActualAllTransactions} D=${dashboardAll} R=${registerAll} | 2026-11: B=${budgetMonth.totalActualAllTransactions}(Uncat=${budgetMonth.uncategorizedActual}) D=${dashboardMonth} R=${registerMonth}`,
        };
      }
    ),

    runCase(
      'test-no-manual-entry',
      'Automated-Only Pipeline (No Manual Entry, No File Upload, Rules-Only Categorization)',
      'Automation Integrity',
      () => {
        const rules: CategorizationRule[] = [
          { id: 'r1', pattern: 'BigBasket', matchType: 'contains', category: 'Groceries', priority: 1, enabled: true },
        ];
        const batch = validateAndProcessRows(
          [
            { rowNumber: 1, date: '2026-11-10', description: 'Unknown Local Kiosk', amount: 300, category: 'Dining' },
            { rowNumber: 2, date: '2026-11-11', description: 'BigBasket Delivery', amount: 900 },
          ],
          rules
        );

        const tx1 = batch.validTransactions[0];
        const tx2 = batch.validTransactions[1];
        const reapplied = applyRulesToTransactions(batch.validTransactions, rules, false);
        const hasInlineFixExport = 'revalidateSingleIssue' in validationModule;
        const hasFileUploadParser = 'parseSpreadsheetFile' in excelExportModule;
        const hasRulesJsonImport = 'validateRulesJson' in categorizationModule;
        const allSourceImport = batch.validTransactions.every((t) => t.source === 'import');
        const noManualOverrideProp = batch.validTransactions.every(
          (t) => !('manualOverride' in t)
        );

        const passed =
          !hasInlineFixExport &&
          !hasFileUploadParser &&
          !hasRulesJsonImport &&
          allSourceImport &&
          noManualOverrideProp &&
          tx1?.category === UNCATEGORIZED &&
          tx2?.category === 'Groceries' &&
          reapplied.changedCount === 0;

        return {
          passed,
          expected: 'No manual entry, no inline edits, no file upload/JSON import parsers; unmatched stays Uncategorized',
          actual: `inlineFix=${hasInlineFixExport}, fileParser=${hasFileUploadParser}, jsonImport=${hasRulesJsonImport}, allImport=${allSourceImport}, noOverride=${noManualOverrideProp}, tx1=${tx1?.category}, tx2=${tx2?.category}`,
        };
      }
    ),
  ];
}
