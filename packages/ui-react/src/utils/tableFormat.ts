import type { TableColumn } from './DataTable.types';

export function numeric<T>({format}: TableColumn<T>) {
  return typeof format === 'object' && ['number', 'currency', 'percent', 'duration'].includes(format.type);
}

// Construct Intl objects once per column, independently of row count.
export function formatter<T>({format}: TableColumn<T>) {
  if (typeof format === 'function') return format;
  if (!format) return undefined;
  if (format.type === 'date' || format.type === 'datetime') {
    const date = new Intl.DateTimeFormat(format.locale, format.options ??
      (format.type === 'date' ? {dateStyle:'medium'} : {dateStyle:'medium', timeStyle:'short'}));
    return (value: unknown) => {
      const parsed = new Date(value as string | number);
      return Number.isNaN(parsed.getTime()) ? String(value) : date.format(parsed);
    };
  }
  if (format.type === 'status' || format.type === 'text') {
    return (value: unknown) => format.labels?.[String(value)] ?? String(value);
  }
  if (format.type === 'currency' || format.type === 'percent' || format.type === 'duration' || format.type === 'number') {
    const options: Intl.NumberFormatOptions = format.type === 'currency'
      ? { style:'currency', currency:format.currency }
      : format.type === 'percent' ? { style:'percent' }
      : format.unit ? { style:'unit', unit:format.unit } : {};
    const number = new Intl.NumberFormat(format.locale, {...options,
      minimumFractionDigits:format.precision, maximumFractionDigits:format.precision});
    const scale = format.type === 'percent' && format.scale === 'whole' ? 100 : 1;
    return (value: unknown) => number.format(Number(value) / scale);
  }
}
