import type { Lang } from '../types/dataset';

export function fmtHkdB(val: number | null | undefined, lang: Lang = 'en', digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return lang === 'zh'
    ? `HK$${val.toFixed(digits)}億`.replace('億', '') && `HK$${val.toFixed(digits)}B`
    : `HK$${val.toFixed(digits)}B`;
}

export function fmtCurrencyB(val: number | null | undefined, lang: Lang = 'en', digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (lang === 'zh') {
    const yi = val * 10;
    return `HK$${yi.toLocaleString('en-US', { maximumFractionDigits: digits === 0 ? 0 : 1 })}億`;
  }
  return `HK$${val.toFixed(digits)}B`;
}

export function fmtCurrencyM(val: number | null | undefined, lang: Lang = 'en', digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (lang === 'zh') {
    if (val >= 100) {
      return `HK$${(val / 100).toFixed(2)}億`;
    }
    return `HK$${val.toFixed(digits)}百萬`;
  }
  return `HK$${val.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}M`;
}

export function fmtPct(val: number | null | undefined, signed = false, digits = 1): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  const sign = signed && val > 0 ? '+' : '';
  return `${sign}${val.toFixed(digits)}%`;
}

export function fmtInt(val: number | null | undefined): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  return Math.round(val).toLocaleString('en-US');
}

export function fmtMillions(val: number | null | undefined, lang: Lang = 'en', digits = 2): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (lang === 'zh') {
    return `${(val * 100).toFixed(1)}萬`;
  }
  return `${val.toFixed(digits)}M`;
}

export function computeCagr(
  startVal: number | null | undefined,
  endVal: number | null | undefined,
  years: number
): number | null {
  if (
    startVal === null ||
    startVal === undefined ||
    endVal === null ||
    endVal === undefined ||
    startVal <= 0 ||
    endVal <= 0 ||
    years <= 0
  ) {
    return null;
  }
  return (Math.pow(endVal / startVal, 1 / years) - 1) * 100;
}

export interface CsvColumn<T> {
  key: string;
  header: string;
  getValue: (row: T) => string | number | null | undefined;
}

export function downloadCsv<T>(filename: string, rows: T[], columns: CsvColumn<T>[]): void {
  const escapeCell = (v: string | number | null | undefined): string => {
    if (v === null || v === undefined) return '';
    const str = String(v);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const headerLine = columns.map((c) => escapeCell(c.header)).join(',');
  const dataLines = rows.map((row) => columns.map((c) => escapeCell(c.getValue(row))).join(','));
  // Prepend UTF-8 BOM for clean Excel rendering of Traditional Chinese
  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
