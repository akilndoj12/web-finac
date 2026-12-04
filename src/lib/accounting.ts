// Logjika kontabël e pastër (pa databazë), që të testohet lehtë.
// Ky skedar nuk duhet të importojë asgjë.

export type AccountType = "AKTIV" | "DETYRIM" | "KAPITAL" | "TE_ARDHURA" | "SHPENZIME";
export type InvoiceType = "SHITJE" | "BLERJE";
export type ItemType = "MALL" | "SHERBIM";
export type PaymentDirection = "ARKETIM" | "PAGESE";
export type PaymentMethod = "ARKE" | "BANKE";

// Kodet e llogarive që përdor programi për postimet automatike.
export const KODET = {
  KLIENTE: "411",
  FURNITORE: "401",
  TVSH_ZBRITSHME: "4456", // TVSH e blerjeve
  TVSH_MBLEDHUR: "4457", // TVSH e shitjeve
  ARKA: "531",
  BANKA: "512",
  SHITJE_MALLRA: "707",
  SHITJE_SHERBIME: "704",
  BLERJE_MALLRA: "607",
  BLERJE_SHERBIME: "628",
} as const;

export const NORMAT_TVSH = [20, 10, 6, 0];

export function round2(n: number): number {
  const sign = n < 0 ? -1 : 1;
  return (sign * Math.round((Math.abs(n) + Number.EPSILON) * 100)) / 100;
}

export interface LineInput {
  quantity: number;
  unitPrice: number;
  vatRate: number;
  itemType?: ItemType | null;
}

export interface Amounts {
  net: number;
  vat: number;
  total: number;
}

export function lineAmounts(l: LineInput): Amounts {
  const net = round2(l.quantity * l.unitPrice);
  const vat = round2((net * l.vatRate) / 100);
  return { net, vat, total: round2(net + vat) };
}

export function invoiceTotals(lines: LineInput[]): Amounts {
  let net = 0;
  let vat = 0;
  for (const l of lines) {
    const a = lineAmounts(l);
    net += a.net;
    vat += a.vat;
  }
  net = round2(net);
  vat = round2(vat);
  return { net, vat, total: round2(net + vat) };
}

export interface EntryLine {
  accountCode: string;
  debit: number;
  credit: number;
  /** true = ky rresht lidhet me partnerin e dokumentit (klient/furnitor) */
  withPartner: boolean;
}

/** Llogaria e të ardhurave/shpenzimeve për një rresht fature. */
export function revenueOrExpenseAccount(type: InvoiceType, itemType?: ItemType | null): string {
  const isGoods = itemType === "MALL";
  if (type === "SHITJE") return isGoods ? KODET.SHITJE_MALLRA : KODET.SHITJE_SHERBIME;
  return isGoods ? KODET.BLERJE_MALLRA : KODET.BLERJE_SHERBIME;
}

/**
 * Rreshtat e ditarit për një faturë.
 * Shitje: Debi 411 (totali) / Kredi 70x (neto) / Kredi 4457 (TVSH)
 * Blerje: Debi 60x (neto) / Debi 4456 (TVSH) / Kredi 401 (totali)
 */
export function invoiceEntryLines(type: InvoiceType, lines: LineInput[]): EntryLine[] {
  const totals = invoiceTotals(lines);
  const byAccount = new Map<string, number>();
  for (const l of lines) {
    const code = revenueOrExpenseAccount(type, l.itemType);
    byAccount.set(code, round2((byAccount.get(code) ?? 0) + lineAmounts(l).net));
  }

  const result: EntryLine[] = [];
  if (type === "SHITJE") {
    result.push({ accountCode: KODET.KLIENTE, debit: totals.total, credit: 0, withPartner: true });
    for (const [code, amount] of byAccount) {
      result.push({ accountCode: code, debit: 0, credit: amount, withPartner: false });
    }
    if (totals.vat !== 0) {
      result.push({ accountCode: KODET.TVSH_MBLEDHUR, debit: 0, credit: totals.vat, withPartner: false });
    }
  } else {
    for (const [code, amount] of byAccount) {
      result.push({ accountCode: code, debit: amount, credit: 0, withPartner: false });
    }
    if (totals.vat !== 0) {
      result.push({ accountCode: KODET.TVSH_ZBRITSHME, debit: totals.vat, credit: 0, withPartner: false });
    }
    result.push({ accountCode: KODET.FURNITORE, debit: 0, credit: totals.total, withPartner: true });
  }
  return result;
}

/** Llogaria e arkës ose e bankës. */
export function cashAccount(method: PaymentMethod): string {
  return method === "ARKE" ? KODET.ARKA : KODET.BANKA;
}

/** Llogaria kundërparti e paracaktuar kur pagesa lidhet me partner. */
export function defaultCounterAccount(direction: PaymentDirection): string {
  return direction === "ARKETIM" ? KODET.KLIENTE : KODET.FURNITORE;
}

/**
 * Arkëtim: Debi 531/512 / Kredi llogaria kundërparti (p.sh. 411)
 * Pagesë:  Debi llogaria kundërparti (p.sh. 401 ose një shpenzim) / Kredi 531/512
 */
export function paymentEntryLines(
  direction: PaymentDirection,
  method: PaymentMethod,
  counterCode: string,
  amount: number,
  withPartner: boolean,
): EntryLine[] {
  const cash = cashAccount(method);
  const a = round2(amount);
  if (direction === "ARKETIM") {
    return [
      { accountCode: cash, debit: a, credit: 0, withPartner: false },
      { accountCode: counterCode, debit: 0, credit: a, withPartner },
    ];
  }
  return [
    { accountCode: counterCode, debit: a, credit: 0, withPartner },
    { accountCode: cash, debit: 0, credit: a, withPartner: false },
  ];
}

export function sumDebitCredit(lines: { debit: number; credit: number }[]) {
  let debit = 0;
  let credit = 0;
  for (const l of lines) {
    debit += l.debit;
    credit += l.credit;
  }
  return { debit: round2(debit), credit: round2(credit) };
}

/** Regjistrimi është i vlefshëm kur Debi = Kredi dhe shuma është > 0. */
export function isBalanced(lines: { debit: number; credit: number }[]): boolean {
  if (lines.some((l) => l.debit < 0 || l.credit < 0)) return false;
  const { debit, credit } = sumDebitCredit(lines);
  return debit > 0 && Math.abs(debit - credit) < 0.005;
}

// ---------- Raportet ----------

export interface AccountSum {
  code: string;
  name: string;
  type: AccountType;
  debit: number;
  credit: number;
}

/** Gjendja "normale": aktivet/shpenzimet në debi, të tjerat në kredi. */
export function normalBalance(type: AccountType, debit: number, credit: number): number {
  return type === "AKTIV" || type === "SHPENZIME" ? round2(debit - credit) : round2(credit - debit);
}

export interface TrialBalance {
  rows: (AccountSum & { balanceDebit: number; balanceCredit: number })[];
  totalDebit: number;
  totalCredit: number;
  totalBalanceDebit: number;
  totalBalanceCredit: number;
}

export function trialBalance(sums: AccountSum[]): TrialBalance {
  const rows = sums
    .filter((s) => s.debit !== 0 || s.credit !== 0)
    .sort((a, b) => a.code.localeCompare(b.code))
    .map((s) => {
      const diff = round2(s.debit - s.credit);
      return { ...s, balanceDebit: diff > 0 ? diff : 0, balanceCredit: diff < 0 ? -diff : 0 };
    });
  const t = (f: (r: (typeof rows)[number]) => number) => round2(rows.reduce((acc, r) => acc + f(r), 0));
  return {
    rows,
    totalDebit: t((r) => r.debit),
    totalCredit: t((r) => r.credit),
    totalBalanceDebit: t((r) => r.balanceDebit),
    totalBalanceCredit: t((r) => r.balanceCredit),
  };
}

export interface ReportLine {
  code: string;
  name: string;
  amount: number;
}

function section(sums: AccountSum[], type: AccountType): { lines: ReportLine[]; total: number } {
  const lines = sums
    .filter((s) => s.type === type)
    .map((s) => ({ code: s.code, name: s.name, amount: normalBalance(s.type, s.debit, s.credit) }))
    .filter((l) => l.amount !== 0)
    .sort((a, b) => a.code.localeCompare(b.code));
  return { lines, total: round2(lines.reduce((acc, l) => acc + l.amount, 0)) };
}

export function incomeStatement(sums: AccountSum[]) {
  const revenues = section(sums, "TE_ARDHURA");
  const expenses = section(sums, "SHPENZIME");
  return { revenues, expenses, result: round2(revenues.total - expenses.total) };
}

export function balanceSheet(sums: AccountSum[]) {
  const assets = section(sums, "AKTIV");
  const liabilities = section(sums, "DETYRIM");
  const equity = section(sums, "KAPITAL");
  const result = incomeStatement(sums).result;
  const totalLiabilitiesAndEquity = round2(liabilities.total + equity.total + result);
  return {
    assets,
    liabilities,
    equity,
    result,
    totalAssets: assets.total,
    totalLiabilitiesAndEquity,
    balanced: Math.abs(assets.total - totalLiabilitiesAndEquity) < 0.005,
  };
}
