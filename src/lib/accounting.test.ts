// Teste për logjikën kontabël. Nis me: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  lineAmounts,
  invoiceTotals,
  invoiceEntryLines,
  paymentEntryLines,
  isBalanced,
  trialBalance,
  incomeStatement,
  balanceSheet,
  round2,
  type AccountSum,
  type EntryLine,
} from "./accounting.ts";

test("round2 rrumbullakos saktë", () => {
  assert.equal(round2(1.005), 1.01);
  assert.equal(round2(2.675), 2.68);
  assert.equal(round2(-1.005), -1.01);
  assert.equal(round2(0.1 + 0.2), 0.3);
});

test("llogaritja e rreshtit me TVSH 20%", () => {
  assert.deepEqual(lineAmounts({ quantity: 3, unitPrice: 1000, vatRate: 20 }), { net: 3000, vat: 600, total: 3600 });
  assert.deepEqual(lineAmounts({ quantity: 1.5, unitPrice: 333.33, vatRate: 6 }), { net: 500, vat: 30, total: 530 });
});

test("totalet e faturës", () => {
  const t = invoiceTotals([
    { quantity: 2, unitPrice: 500, vatRate: 20 },
    { quantity: 1, unitPrice: 1000, vatRate: 0 },
  ]);
  assert.deepEqual(t, { net: 2000, vat: 200, total: 2200 });
});

const lines = [
  { quantity: 2, unitPrice: 1000, vatRate: 20, itemType: "MALL" as const },
  { quantity: 1, unitPrice: 500, vatRate: 20, itemType: "SHERBIM" as const },
];

test("fatura e shitjes: Debi 411 / Kredi 707, 704, 4457", () => {
  const e = invoiceEntryLines("SHITJE", lines);
  assert.ok(isBalanced(e));
  const by = (c: string) => e.find((l) => l.accountCode === c)!;
  assert.equal(by("411").debit, 3000);
  assert.equal(by("411").withPartner, true);
  assert.equal(by("707").credit, 2000);
  assert.equal(by("704").credit, 500);
  assert.equal(by("4457").credit, 500);
});

test("fatura e blerjes: Debi 607, 628, 4456 / Kredi 401", () => {
  const e = invoiceEntryLines("BLERJE", lines);
  assert.ok(isBalanced(e));
  const by = (c: string) => e.find((l) => l.accountCode === c)!;
  assert.equal(by("607").debit, 2000);
  assert.equal(by("628").debit, 500);
  assert.equal(by("4456").debit, 500);
  assert.equal(by("401").credit, 3000);
});

test("fatura pa TVSH nuk krijon rresht TVSH", () => {
  const e = invoiceEntryLines("SHITJE", [{ quantity: 1, unitPrice: 100, vatRate: 0, itemType: "MALL" }]);
  assert.equal(e.length, 2);
  assert.ok(isBalanced(e));
});

test("arkëtim dhe pagesë", () => {
  const a = paymentEntryLines("ARKETIM", "ARKE", "411", 1200, true);
  assert.deepEqual(a.map((l) => [l.accountCode, l.debit, l.credit]), [["531", 1200, 0], ["411", 0, 1200]]);
  const p = paymentEntryLines("PAGESE", "BANKE", "401", 800, true);
  assert.deepEqual(p.map((l) => [l.accountCode, l.debit, l.credit]), [["401", 800, 0], ["512", 0, 800]]);
  assert.ok(isBalanced(a) && isBalanced(p));
});

test("regjistrim i pabalancuar refuzohet", () => {
  assert.equal(isBalanced([{ debit: 100, credit: 0 }, { debit: 0, credit: 99 }]), false);
  assert.equal(isBalanced([]), false);
  assert.equal(isBalanced([{ debit: -5, credit: 0 }, { debit: 0, credit: -5 }]), false);
});

test("bilanci del i barabartë pas disa veprimeve", () => {
  const names: Record<string, [string, AccountSum["type"]]> = {
    "101": ["Kapitali", "KAPITAL"],
    "411": ["Klientë", "AKTIV"],
    "401": ["Furnitorë", "DETYRIM"],
    "4456": ["TVSH zbritshme", "AKTIV"],
    "4457": ["TVSH mbledhur", "DETYRIM"],
    "512": ["Banka", "AKTIV"],
    "531": ["Arka", "AKTIV"],
    "607": ["Blerje mallra", "SHPENZIME"],
    "628": ["Shërbime", "SHPENZIME"],
    "704": ["Shitje shërbime", "TE_ARDHURA"],
    "707": ["Shitje mallra", "TE_ARDHURA"],
  };
  const all: EntryLine[] = [
    // kapitali fillestar në bankë
    { accountCode: "512", debit: 100000, credit: 0, withPartner: false },
    { accountCode: "101", debit: 0, credit: 100000, withPartner: false },
    ...invoiceEntryLines("BLERJE", lines),
    ...invoiceEntryLines("SHITJE", [{ quantity: 5, unitPrice: 1500, vatRate: 20, itemType: "MALL" }]),
    ...paymentEntryLines("ARKETIM", "ARKE", "411", 4000, true),
    ...paymentEntryLines("PAGESE", "BANKE", "401", 3000, true),
  ];
  const map = new Map<string, AccountSum>();
  for (const l of all) {
    const [name, type] = names[l.accountCode];
    const s = map.get(l.accountCode) ?? { code: l.accountCode, name, type, debit: 0, credit: 0 };
    s.debit = round2(s.debit + l.debit);
    s.credit = round2(s.credit + l.credit);
    map.set(l.accountCode, s);
  }
  const sums = [...map.values()];

  const tb = trialBalance(sums);
  assert.equal(tb.totalDebit, tb.totalCredit);
  assert.equal(tb.totalBalanceDebit, tb.totalBalanceCredit);

  const pl = incomeStatement(sums);
  assert.equal(pl.revenues.total, 7500);
  assert.equal(pl.expenses.total, 2500);
  assert.equal(pl.result, 5000);

  const bs = balanceSheet(sums);
  assert.ok(bs.balanced, `Aktive ${bs.totalAssets} != Pasive ${bs.totalLiabilitiesAndEquity}`);
});
