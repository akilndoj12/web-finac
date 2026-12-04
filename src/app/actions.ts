"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { postInvoice, unpostInvoice, createPaymentWithEntry } from "@/lib/posting";
import { lineAmounts, invoiceTotals, isBalanced, round2, NORMAT_TVSH } from "@/lib/accounting";
import type { AccountType, InvoiceType, ItemType, PartnerType, PaymentDirection, PaymentMethod } from "@prisma/client";

// ---------- ndihmës ----------

function str(fd: FormData, key: string): string {
  return String(fd.get(key) ?? "").trim();
}
function optStr(fd: FormData, key: string): string | null {
  return str(fd, key) || null;
}
function num(fd: FormData, key: string): number {
  const n = Number(str(fd, key).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
function optInt(fd: FormData, key: string): number | null {
  const n = parseInt(str(fd, key), 10);
  return Number.isFinite(n) ? n : null;
}
function date(fd: FormData, key: string): Date {
  const v = str(fd, key);
  return v ? new Date(`${v}T12:00:00`) : new Date();
}
function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Ndodhi një gabim.";
}
/** Kthen përdoruesin në faqe me një mesazh gabimi. */
function fail(path: string, msg: string): never {
  redirect(`${path}${path.includes("?") ? "&" : "?"}gabim=${encodeURIComponent(msg)}`);
}

// ---------- Firma ----------

export async function saveCompany(fd: FormData) {
  const data = {
    name: str(fd, "name") || "Firma ime",
    nipt: optStr(fd, "nipt"),
    address: optStr(fd, "address"),
    phone: optStr(fd, "phone"),
    email: optStr(fd, "email"),
    bankAccount: optStr(fd, "bankAccount"),
  };
  await prisma.company.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  revalidatePath("/", "layout");
  redirect("/cilesimet?ok=1");
}

// ---------- Plani kontabël ----------

export async function createAccount(fd: FormData) {
  const code = str(fd, "code");
  const name = str(fd, "name");
  const type = str(fd, "type") as AccountType;
  if (!code || !name) fail("/llogarite", "Kodi dhe emri janë të detyrueshëm.");
  if (await prisma.account.findUnique({ where: { code } })) fail("/llogarite", `Llogaria ${code} ekziston.`);
  await prisma.account.create({ data: { code, name, type } });
  revalidatePath("/llogarite");
  redirect("/llogarite?ok=1");
}

// ---------- Partnerët ----------

export async function createPartner(fd: FormData) {
  const name = str(fd, "name");
  if (!name) fail("/partneret", "Emri është i detyrueshëm.");
  await prisma.partner.create({
    data: {
      name,
      nipt: optStr(fd, "nipt"),
      address: optStr(fd, "address"),
      phone: optStr(fd, "phone"),
      email: optStr(fd, "email"),
      type: (str(fd, "type") || "KLIENT") as PartnerType,
    },
  });
  revalidatePath("/partneret");
  redirect("/partneret?ok=1");
}

// ---------- Artikujt ----------

export async function createItem(fd: FormData) {
  const code = str(fd, "code");
  const name = str(fd, "name");
  if (!code || !name) fail("/artikujt", "Kodi dhe emri janë të detyrueshëm.");
  if (await prisma.item.findUnique({ where: { code } })) fail("/artikujt", `Artikulli me kod ${code} ekziston.`);
  const vatRate = num(fd, "vatRate");
  await prisma.item.create({
    data: {
      code,
      name,
      unit: str(fd, "unit") || "copë",
      type: (str(fd, "type") || "MALL") as ItemType,
      salePrice: round2(num(fd, "salePrice")),
      purchasePrice: round2(num(fd, "purchasePrice")),
      vatRate: NORMAT_TVSH.includes(vatRate) ? vatRate : 20,
    },
  });
  revalidatePath("/artikujt");
  redirect("/artikujt?ok=1");
}

// ---------- Faturat ----------

interface RawLine {
  itemId: number | null;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
}

export async function createInvoice(fd: FormData) {
  const type = (str(fd, "type") === "BLERJE" ? "BLERJE" : "SHITJE") as InvoiceType;
  const back = `/faturat/e-re?lloji=${type}`;
  const partnerId = optInt(fd, "partnerId");
  const number = str(fd, "number");
  if (!partnerId) fail(back, "Zgjidh klientin/furnitorin.");
  if (!number) fail(back, "Numri i faturës është i detyrueshëm.");

  let raw: RawLine[] = [];
  try {
    raw = JSON.parse(str(fd, "lines") || "[]");
  } catch {
    fail(back, "Rreshtat e faturës nuk janë të vlefshëm.");
  }
  const lines = raw
    .map((l) => ({
      itemId: l.itemId ? Number(l.itemId) : null,
      description: String(l.description ?? "").trim(),
      quantity: Number(l.quantity) || 0,
      unitPrice: round2(Number(l.unitPrice) || 0),
      vatRate: NORMAT_TVSH.includes(Number(l.vatRate)) ? Number(l.vatRate) : 20,
    }))
    .filter((l) => l.description && l.quantity > 0);
  if (lines.length === 0) fail(back, "Shto të paktën një rresht me sasi më të madhe se 0.");

  if (await prisma.invoice.findUnique({ where: { type_number: { type, number } } })) {
    fail(back, `Ekziston tashmë një faturë ${type === "SHITJE" ? "shitjeje" : "blerjeje"} me numër ${number}.`);
  }

  const totals = invoiceTotals(lines);
  const dueDate = str(fd, "dueDate");
  const inv = await prisma.invoice.create({
    data: {
      type,
      number,
      date: date(fd, "date"),
      dueDate: dueDate ? new Date(`${dueDate}T12:00:00`) : null,
      partnerId: partnerId!,
      notes: optStr(fd, "notes"),
      netTotal: totals.net,
      vatTotal: totals.vat,
      total: totals.total,
      lines: {
        create: lines.map((l) => ({ ...l, ...lineAmounts(l) })),
      },
    },
  });

  let error: string | null = null;
  if (str(fd, "veprimi") === "posto") {
    try {
      await postInvoice(inv.id);
    } catch (e) {
      error = errorMessage(e);
    }
  }
  revalidatePath("/faturat");
  if (error) fail(`/faturat/${inv.id}`, error);
  redirect(`/faturat/${inv.id}?ok=1`);
}

export async function postInvoiceAction(id: number) {
  let error: string | null = null;
  try {
    await postInvoice(id);
  } catch (e) {
    error = errorMessage(e);
  }
  revalidatePath("/", "layout");
  if (error) fail(`/faturat/${id}`, error);
  redirect(`/faturat/${id}?ok=1`);
}

export async function unpostInvoiceAction(id: number) {
  await unpostInvoice(id);
  revalidatePath("/", "layout");
  redirect(`/faturat/${id}`);
}

export async function deleteInvoiceAction(id: number) {
  const inv = await prisma.invoice.findUnique({ where: { id } });
  if (!inv) redirect("/faturat");
  if (inv.status === "POSTUAR") fail(`/faturat/${id}`, "Anulo postimin para se ta fshish faturën.");
  await prisma.invoice.delete({ where: { id } });
  revalidatePath("/faturat");
  redirect(`/faturat?lloji=${inv.type}`);
}

// ---------- Arka dhe banka ----------

export async function createPayment(fd: FormData) {
  const amount = round2(num(fd, "amount"));
  if (amount <= 0) fail("/pagesat", "Shuma duhet të jetë më e madhe se 0.");
  const direction = (str(fd, "direction") === "PAGESE" ? "PAGESE" : "ARKETIM") as PaymentDirection;
  const method = (str(fd, "method") === "BANKE" ? "BANKE" : "ARKE") as PaymentMethod;
  const description =
    str(fd, "description") || (direction === "ARKETIM" ? "Arkëtim" : "Pagesë") + (method === "ARKE" ? " me arkë" : " me bankë");

  let error: string | null = null;
  try {
    await createPaymentWithEntry({
      date: date(fd, "date"),
      direction,
      method,
      partnerId: optInt(fd, "partnerId"),
      counterAccountId: optInt(fd, "counterAccountId"),
      amount,
      description,
    });
  } catch (e) {
    error = errorMessage(e);
  }
  revalidatePath("/", "layout");
  if (error) fail("/pagesat", error);
  redirect("/pagesat?ok=1");
}

export async function deletePayment(id: number) {
  // Regjistrimi kontabël fshihet automatikisht (onDelete: Cascade)
  await prisma.payment.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/pagesat");
}

// ---------- Ditari ----------

interface RawJournalLine {
  accountId: number;
  partnerId: number | null;
  debit: number;
  credit: number;
  description?: string;
}

export async function createJournalEntry(fd: FormData) {
  const back = "/ditari/i-ri";
  const description = str(fd, "description");
  if (!description) fail(back, "Përshkrimi është i detyrueshëm.");
  let raw: RawJournalLine[] = [];
  try {
    raw = JSON.parse(str(fd, "lines") || "[]");
  } catch {
    fail(back, "Rreshtat nuk janë të vlefshëm.");
  }
  const lines = raw
    .map((l) => ({
      accountId: Number(l.accountId),
      partnerId: l.partnerId ? Number(l.partnerId) : null,
      debit: round2(Number(l.debit) || 0),
      credit: round2(Number(l.credit) || 0),
      description: l.description?.trim() || null,
    }))
    .filter((l) => l.accountId && (l.debit > 0 || l.credit > 0));
  if (lines.length < 2) fail(back, "Regjistrimi duhet të ketë të paktën dy rreshta.");
  if (!isBalanced(lines)) fail(back, "Regjistrimi nuk është i balancuar: totali Debi duhet të jetë i barabartë me totalin Kredi.");

  await prisma.journalEntry.create({
    data: {
      date: date(fd, "date"),
      description,
      reference: optStr(fd, "reference"),
      lines: { create: lines },
    },
  });
  revalidatePath("/", "layout");
  redirect("/ditari?ok=1");
}

export async function deleteJournalEntry(id: number) {
  const entry = await prisma.journalEntry.findUnique({ where: { id } });
  if (!entry) redirect("/ditari");
  if (entry.invoiceId || entry.paymentId) {
    fail("/ditari", "Ky regjistrim vjen nga një faturë ose pagesë. Anuloje atje.");
  }
  await prisma.journalEntry.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/ditari");
}

// ---------- Magazina ----------

export async function createStockAdjustment(fd: FormData) {
  const itemId = optInt(fd, "itemId");
  const quantity = num(fd, "quantity");
  if (!itemId || quantity === 0) fail("/magazina", "Zgjidh artikullin dhe vendos një sasi (+ hyrje, - dalje).");
  const item = await prisma.item.findUnique({ where: { id: itemId! } });
  if (!item) fail("/magazina", "Artikulli nuk u gjet.");
  await prisma.stockMovement.create({
    data: {
      date: date(fd, "date"),
      itemId: item.id,
      quantity,
      unitCost: item.purchasePrice,
      note: str(fd, "note") || "Rregullim inventari",
    },
  });
  revalidatePath("/magazina");
  redirect("/magazina?ok=1");
}

