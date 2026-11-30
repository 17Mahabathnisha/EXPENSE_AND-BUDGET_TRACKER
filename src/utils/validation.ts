import {
  CORE_CATEGORIES,
  CategorizationRule,
  Transaction,
  UNCATEGORIZED,
  ValidationIssue,
} from '../types/finance';
import { categorizeDescription } from './categorization';

export interface RawRowInput {
  rowNumber: number;
  date: unknown;
  description: unknown;
  amount: unknown;
  category?: unknown;
  merchant?: unknown;
}

export interface ValidationBatchResult {
  validTransactions: Transaction[];
  invalidRows: ValidationIssue[];
  importedTotal: number;
  validTotal: number;
  rejectedTotal: number;
}

export function normalizeDate(raw: unknown): { valid: boolean; isoDate: string; reason?: string } {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return { valid: false, isoDate: '', reason: 'Missing date' };
  }

  // Handle Excel serial date numbers (e.g. 46000)
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    if (raw > 20000 && raw < 90000) {
      const utcDays = Math.floor(raw - 25569);
      const d = new Date(utcDays * 86400 * 1000);
      if (!Number.isNaN(d.getTime())) {
        const yyyy = d.getUTCFullYear();
        const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(d.getUTCDate()).padStart(2, '0');
        return { valid: true, isoDate: `${yyyy}-${mm}-${dd}` };
      }
    }
    return { valid: false, isoDate: '', reason: `Invalid numeric date: ${raw}` };
  }

  const str = String(raw).trim();

  // Strict YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(str);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (isValidCalendarDate(year, month, day)) {
      return {
        valid: true,
        isoDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      };
    }
    return { valid: false, isoDate: '', reason: `Invalid calendar date: "${str}"` };
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(str);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    // Interpret as DD/MM/YYYY if first > 12 or default DD/MM/YYYY, fallback MM/DD/YYYY if second > 12
    let day = first;
    let month = second;
    if (second > 12 && first <= 12) {
      month = first;
      day = second;
    }
    if (isValidCalendarDate(year, month, day)) {
      return {
        valid: true,
        isoDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      };
    }
    return { valid: false, isoDate: '', reason: `Invalid date format: "${str}"` };
  }

  // Fallback for ISO timestamps or standard Date strings like "Nov 14, 2026"
  if (/^\d{4}-\d{2}-\d{2}T/.test(str) || /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}$/.test(str)) {
    const parsed = new Date(str);
    if (!Number.isNaN(parsed.getTime())) {
      const year = parsed.getFullYear();
      const month = parsed.getMonth() + 1;
      const day = parsed.getDate();
      if (year >= 1990 && year <= 2100 && isValidCalendarDate(year, month, day)) {
        return {
          valid: true,
          isoDate: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        };
      }
    }
  }

  return { valid: false, isoDate: '', reason: `Unrecognized or invalid date: "${str}"` };
}

function isValidCalendarDate(year: number, month: number, day: number): boolean {
  if (year < 1990 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const d = new Date(Date.UTC(year, month - 1, day));
  return (
    d.getUTCFullYear() === year &&
    d.getUTCMonth() === month - 1 &&
    d.getUTCDate() === day
  );
}

export function parseNumericAmount(raw: unknown): {
  isNumeric: boolean;
  value: number;
  validPositive: boolean;
  reason?: string;
} {
  if (raw === null || raw === undefined || String(raw).trim() === '') {
    return { isNumeric: false, value: 0, validPositive: false, reason: 'Missing amount' };
  }

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) {
      return { isNumeric: false, value: 0, validPositive: false, reason: 'Amount is not finite' };
    }
    if (raw <= 0) {
      return {
        isNumeric: true,
        value: round2(raw),
        validPositive: false,
        reason: raw === 0 ? 'Amount cannot be zero' : `Negative amount (${raw}) not allowed`,
      };
    }
    return { isNumeric: true, value: round2(raw), validPositive: true };
  }

  const cleaned = String(raw)
    .trim()
    .replace(/[₹$€£¥,\s]/g, '');

  if (cleaned === '' || !/^[+-]?\d+(\.\d+)?$/.test(cleaned)) {
    return {
      isNumeric: false,
      value: 0,
      validPositive: false,
      reason: `Non-numeric amount: "${String(raw)}"`,
    };
  }

  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return {
      isNumeric: false,
      value: 0,
      validPositive: false,
      reason: `Non-numeric amount: "${String(raw)}"`,
    };
  }

  if (num <= 0) {
    return {
      isNumeric: true,
      value: round2(num),
      validPositive: false,
      reason: num === 0 ? 'Amount must be greater than zero' : `Negative amount (${num}) rejected`,
    };
  }

  return { isNumeric: true, value: round2(num), validPositive: true };
}

export function validateCategoryName(
  rawCategory: unknown,
  knownCategories: readonly string[] = CORE_CATEGORIES
): { valid: boolean; normalizedCategory: string; reason?: string } {
  const trimmed = rawCategory === null || rawCategory === undefined ? '' : String(rawCategory).trim();
  if (trimmed === '' || trimmed.toLowerCase() === UNCATEGORIZED.toLowerCase()) {
    return { valid: true, normalizedCategory: '' };
  }

  const found = knownCategories.find(
    (cat) => cat.toLowerCase() === trimmed.toLowerCase()
  );
  if (!found) {
    return {
      valid: false,
      normalizedCategory: trimmed,
      reason: `Unknown category: "${trimmed}"`,
    };
  }

  return { valid: true, normalizedCategory: found };
}

export function inferMerchant(rawMerchant: unknown, description: string): string {
  const m = rawMerchant === null || rawMerchant === undefined ? '' : String(rawMerchant).trim();
  if (m) return m;
  const desc = description.trim();
  if (!desc) return 'Unknown Merchant';
  const cleaned = desc
    .replace(/\b(UPI|POS|CARD|TXN|REF|PAYMENT|BILL|DEBIT)\b/gi, '')
    .replace(/[-_/#*\d]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const words = cleaned.split(' ').filter(Boolean).slice(0, 3);
  return words.length > 0 ? words.join(' ') : desc.slice(0, 24);
}

export function validateAndProcessRows(
  rows: RawRowInput[],
  rules: CategorizationRule[],
  knownCategories: readonly string[] = CORE_CATEGORIES
): ValidationBatchResult {
  const validTransactions: Transaction[] = [];
  const invalidRows: ValidationIssue[] = [];
  let importedTotal = 0;
  let validTotal = 0;
  let rejectedTotal = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rowNumber = row.rowNumber ?? i + 1;
    const rawDesc = row.description === null || row.description === undefined ? '' : String(row.description).trim();
    const reasons: string[] = [];

    const dateCheck = normalizeDate(row.date);
    if (!dateCheck.valid && dateCheck.reason) {
      reasons.push(dateCheck.reason);
    }

    if (!rawDesc) {
      reasons.push('Missing description');
    }

    const amountCheck = parseNumericAmount(row.amount);
    if (!amountCheck.validPositive && amountCheck.reason) {
      reasons.push(amountCheck.reason);
    }

    const catCheck = validateCategoryName(row.category, knownCategories);
    if (!catCheck.valid && catCheck.reason) {
      reasons.push(catCheck.reason);
    }

    const numericValue = amountCheck.isNumeric ? amountCheck.value : 0;
    importedTotal = round2(importedTotal + numericValue);

    if (reasons.length > 0) {
      rejectedTotal = round2(rejectedTotal + numericValue);
      invalidRows.push({
        id: `inv-${rowNumber}-${Math.random().toString(36).slice(2, 8)}`,
        rowNumber,
        rawDate: row.date === null || row.date === undefined ? '' : String(row.date),
        rawDescription: rawDesc,
        rawAmount: row.amount === null || row.amount === undefined ? '' : String(row.amount),
        rawCategory: row.category === null || row.category === undefined ? '' : String(row.category),
        rawMerchant: row.merchant === null || row.merchant === undefined ? '' : String(row.merchant),
        reasons,
        originalNumericAmount: numericValue,
      });
    } else {
      const merchant = inferMerchant(row.merchant, rawDesc);
      const matched = categorizeDescription(rawDesc, merchant, rules);
      const finalCategory = matched || UNCATEGORIZED;

      validTotal = round2(validTotal + amountCheck.value);
      validTransactions.push({
        id: `tx-${rowNumber}-${Math.random().toString(36).slice(2, 9)}`,
        rowNumber,
        date: dateCheck.isoDate,
        description: rawDesc,
        merchant,
        amount: amountCheck.value,
        category: finalCategory,
        source: 'import',
        importedNumericAmount: amountCheck.value,
      });
    }
  }

  return {
    validTransactions,
    invalidRows,
    importedTotal: round2(importedTotal),
    validTotal: round2(validTotal),
    rejectedTotal: round2(rejectedTotal),
  };
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
