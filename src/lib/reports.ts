import { prisma } from "./db";
import { round2, type AccountSum } from "./accounting";

export function parsePeriod(sp: { nga?: string; deri?: string }) {
  const year = new Date().getFullYear();
  const nga = sp.nga || `${year}-01-01`;
  const deri = sp.deri || `${year}-12-31`;
  return {
    nga,
    deri,
    from: new Date(`${nga}T00:00:00`),
    to: new Date(`${deri}T23:59:59.999`),
  };
}

/** Shumat Debi/Kredi për çdo llogari në një periudhë (ose deri në një datë). */
export async function accountSums(from: Date | null, to: Date): Promise<AccountSum[]> {
  const grouped = await prisma.journalLine.groupBy({
    by: ["accountId"],
    where: { entry: { date: from ? { gte: from, lte: to } : { lte: to } } },
    _sum: { debit: true, credit: true },
  });
  const accounts = await prisma.account.findMany();
  const byId = new Map(accounts.map((a) => [a.id, a]));
  return grouped
    .map((g) => {
      const a = byId.get(g.accountId)!;
      return {
        code: a.code,
        name: a.name,
        type: a.type,
        debit: round2(Number(g._sum.debit ?? 0)),
        credit: round2(Number(g._sum.credit ?? 0)),
      };
    })
    .sort((x, y) => x.code.localeCompare(y.code));
}

/** Gjendja Debi - Kredi e një llogarie (p.sh. arka 531). */
export async function accountBalance(code: string): Promise<number> {
  const agg = await prisma.journalLine.aggregate({
    where: { account: { code } },
    _sum: { debit: true, credit: true },
  });
  return round2(Number(agg._sum.debit ?? 0) - Number(agg._sum.credit ?? 0));
}

/** Gjendja e çdo partneri te një llogari (411 klientë ose 401 furnitorë), Debi - Kredi. */
export async function partnerBalances(code: string): Promise<Map<number, number>> {
  const grouped = await prisma.journalLine.groupBy({
    by: ["partnerId"],
    where: { account: { code }, partnerId: { not: null } },
    _sum: { debit: true, credit: true },
  });
  return new Map(
    grouped.map((g) => [g.partnerId as number, round2(Number(g._sum.debit ?? 0) - Number(g._sum.credit ?? 0))]),
  );
}

/** Sasia në magazinë për çdo artikull. */
export async function stockLevels(): Promise<Map<number, number>> {
  const grouped = await prisma.stockMovement.groupBy({ by: ["itemId"], _sum: { quantity: true } });
  return new Map(grouped.map((g) => [g.itemId, Number(g._sum.quantity ?? 0)]));
}
