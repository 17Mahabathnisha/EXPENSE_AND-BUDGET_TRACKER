import { CURRENCIES, CurrencyCode } from '../types/finance';

export function formatCurrency(
  value: number,
  currency: CurrencyCode = 'INR',
  options?: { compact?: boolean; decimals?: number }
): string {
  const cfg = CURRENCIES[currency] || CURRENCIES.INR;
  const safeVal = Number.isFinite(value) ? value : 0;
  const decimals = options?.decimals ?? (currency === 'JPY' ? 0 : 2);

  if (options?.compact && Math.abs(safeVal) >= 1000) {
    if (currency === 'INR') {
      if (Math.abs(safeVal) >= 100000) {
        return `${cfg.symbol}${(safeVal / 100000).toFixed(2)}L`;
      }
      if (Math.abs(safeVal) >= 1000) {
        return `${cfg.symbol}${(safeVal / 1000).toFixed(1)}k`;
      }
    }
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency: cfg.code,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(safeVal);
  }

  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.code,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeVal);
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCIES[currency]?.symbol ?? '₹';
}
