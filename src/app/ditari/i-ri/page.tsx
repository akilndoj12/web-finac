import { prisma } from "@/lib/db";
import { isoDate } from "@/lib/money";
import JournalForm from "./JournalForm";
import Notice, { type SearchParams } from "@/components/Notice";

export default async function NewJournalEntry({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [accounts, partners] = await Promise.all([
    prisma.account.findMany({ orderBy: { code: "asc" } }),
    prisma.partner.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <>
      <h1>Regjistrim manual në ditar</h1>
      <Notice gabim={sp.gabim} />
      <p className="muted">
        Për veprime që nuk kalojnë nga faturat ose pagesat: kapitali fillestar, pagat, amortizimi, mbyllja e TVSH-së etj.
      </p>
      <JournalForm
        today={isoDate()}
        accounts={accounts.map((a) => ({ id: a.id, label: `${a.code} · ${a.name}` }))}
        partners={partners.map((p) => ({ id: p.id, label: p.name }))}
      />
    </>
  );
}
