const nf = new Intl.NumberFormat("sq-AL", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qf = new Intl.NumberFormat("sq-AL", { maximumFractionDigits: 3 });

/** Formaton një shumë parash: 12 345,60 */
export function fmt(n: number | string | { toString(): string } | null | undefined): string {
  return nf.format(Number(n ?? 0));
}

/** Formaton një sasi: 12,5 */
export function fmtQty(n: number | string | { toString(): string } | null | undefined): string {
  return qf.format(Number(n ?? 0));
}

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  return `${dd}.${mm}.${date.getFullYear()}`;
}

/** Data në formatin YYYY-MM-DD për <input type="date"> */
export function isoDate(d: Date = new Date()): string {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}
