// Postimet në ditar: faturat dhe pagesat krijojnë automatikisht regjistrimet kontabël.
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import {
  invoiceEntryLines,
  paymentEntryLines,
  defaultCounterAccount,
  isBalanced,
  type EntryLine,
  type PaymentDirection,
  type PaymentMethod,
} from "./accounting";

type Tx = Prisma.TransactionClient;

async function accountIdsByCode(tx: Tx, codes: string[]): Promise<Map<string, number>> {
  const accounts = await tx.account.findMany({ where: { code: { in: codes } } });
  const map = new Map(accounts.map((a) => [a.code, a.id]));
  for (const c of codes) {
    if (!map.has(c)) throw new Error(`Llogaria ${c} nuk ekziston në planin kontabël. Shtoje te "Plani kontabël".`);
  }
  return map;
}

export async function createEntry(
  tx: Tx,
  data: { date: Date; description: string; reference?: string | null; invoiceId?: number; paymentId?: number },
  lines: EntryLine[],
  partnerId: number | null,
) {
  if (!isBalanced(lines)) throw new Error("Regjistrimi nuk është i balancuar (Debi ≠ Kredi).");
  const ids = await accountIdsByCode(tx, [...new Set(lines.map((l) => l.accountCode))]);
  return tx.journalEntry.create({
    data: {
      ...data,
      lines: {
        create: lines
          .filter((l) => l.debit !== 0 || l.credit !== 0)
          .map((l) => ({
            accountId: ids.get(l.accountCode)!,
            debit: l.debit,
            credit: l.credit,
            partnerId: l.withPartner ? partnerId : null,
          })),
      },
    },
  });
}

/** Poston faturën: krijon regjistrimin në ditar dhe lëvizjet e magazinës. */
export async function postInvoice(id: number) {
  await prisma.$transaction(async (tx) => {
    const inv = await tx.invoice.findUnique({ where: { id }, include: { lines: { include: { item: true } } } });
    if (!inv) throw new Error("Fatura nuk u gjet.");
    if (inv.status === "POSTUAR") throw new Error("Fatura është postuar tashmë.");
    if (inv.lines.length === 0) throw new Error("Fatura nuk ka rreshta.");

    const entryLines = invoiceEntryLines(
      inv.type,
      inv.lines.map((l) => ({
        quantity: Number(l.quantity),
        unitPrice: Number(l.unitPrice),
        vatRate: l.vatRate,
        itemType: l.item?.type ?? null,
      })),
    );

    const label = inv.type === "SHITJE" ? "shitjes" : "blerjes";
    await createEntry(
      tx,
      { date: inv.date, description: `Fatura e ${label} nr. ${inv.number}`, reference: inv.number, invoiceId: inv.id },
      entryLines,
      inv.partnerId,
    );

    // Magazina: blerja shton sasi, shitja zbret sasi (vetëm për mallrat)
    const sign = inv.type === "BLERJE" ? 1 : -1;
    const goods = inv.lines.filter((l) => l.item && l.item.type === "MALL");
    if (goods.length) {
      await tx.stockMovement.createMany({
        data: goods.map((l) => ({
          date: inv.date,
          itemId: l.itemId!,
          quantity: sign * Number(l.quantity),
          unitCost: inv.type === "BLERJE" ? Number(l.unitPrice) : Number(l.item!.purchasePrice),
          invoiceId: inv.id,
          note: `Fatura e ${label} nr. ${inv.number}`,
        })),
      });
    }

    // Çmimi i fundit i blerjes ruhet te artikulli
    if (inv.type === "BLERJE") {
      for (const l of goods) {
        await tx.item.update({ where: { id: l.itemId! }, data: { purchasePrice: l.unitPrice } });
      }
    }

    await tx.invoice.update({ where: { id }, data: { status: "POSTUAR" } });
  });
}

/** Anulon postimin: fshin regjistrimin kontabël dhe lëvizjet e magazinës, fatura kthehet në draft. */
export async function unpostInvoice(id: number) {
  await prisma.$transaction(async (tx) => {
    await tx.journalEntry.deleteMany({ where: { invoiceId: id } });
    await tx.stockMovement.deleteMany({ where: { invoiceId: id } });
    await tx.invoice.update({ where: { id }, data: { status: "DRAFT" } });
  });
}

export async function createPaymentWithEntry(input: {
  date: Date;
  direction: PaymentDirection;
  method: PaymentMethod;
  partnerId: number | null;
  counterAccountId: number | null;
  amount: number;
  description: string;
}) {
  return prisma.$transaction(async (tx) => {
    let counterCode: string;
    if (input.counterAccountId) {
      const acc = await tx.account.findUnique({ where: { id: input.counterAccountId } });
      if (!acc) throw new Error("Llogaria kundërparti nuk u gjet.");
      counterCode = acc.code;
    } else if (input.partnerId) {
      counterCode = defaultCounterAccount(input.direction);
    } else {
      throw new Error("Zgjidh një partner ose një llogari kundërparti.");
    }

    const payment = await tx.payment.create({
      data: {
        date: input.date,
        direction: input.direction,
        method: input.method,
        partnerId: input.partnerId,
        counterAccountId: input.counterAccountId,
        amount: input.amount,
        description: input.description,
      },
    });

    const lines = paymentEntryLines(input.direction, input.method, counterCode, input.amount, !!input.partnerId);
    await createEntry(
      tx,
      { date: input.date, description: input.description, reference: `PG-${payment.id}`, paymentId: payment.id },
      lines,
      input.partnerId,
    );
    return payment;
  });
}
