import Link from "next/link";
import { prisma } from "@/lib/db";
import { deleteJournalEntry } from "../actions";
import { fmt, fmtDate } from "@/lib/money";
import { parsePeriod } from "@/lib/reports";
import Notice, { type SearchParams } from "@/components/Notice";
import ConfirmButton from "@/components/ConfirmButton";

export default async function Journal({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { nga, deri, from, to } = parsePeriod(sp);
  const entries = await prisma.journalEntry.findMany({
    where: { date: { gte: from, lte: to } },
    include: { lines: { include: { account: true, partner: true }, orderBy: { id: "asc" } } },
    orderBy: [{ date: "desc" }, { id: "desc" }],
    take: 300,
  });

  return (
    <>
      <div className="spread">
        <h1>Ditari kontabël</h1>
        <Link className="btn" href="/ditari/i-ri">+ Regjistrim manual</Link>
      </div>
      <Notice gabim={sp.gabim} ok={sp.ok} />

      <form className="row" style={{ marginBottom: 12 }}>
        <label>Nga<input type="date" name="nga" defaultValue={nga} /></label>
        <label>Deri<input type="date" name="deri" defaultValue={deri} /></label>
        <button className="btn secondary" style={{ alignSelf: "end" }}>Shfaq</button>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Përshkrimi</th>
              <th>Llogaria</th>
              <th>Partneri</th>
              <th className="num">Debi</th>
              <th className="num">Kredi</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) =>
              e.lines.map((l, idx) => (
                <tr key={l.id} style={idx === 0 ? { borderTop: "2px solid #c9d0d8" } : undefined}>
                  <td>{idx === 0 ? fmtDate(e.date) : ""}</td>
                  <td>
                    {idx === 0 &&
                      (e.invoiceId ? <Link href={`/faturat/${e.invoiceId}`}>{e.description}</Link> : e.description)}
                  </td>
                  <td>{l.account.code} · {l.account.name}</td>
                  <td>{l.partner?.name}</td>
                  <td className="num">{Number(l.debit) ? fmt(l.debit) : ""}</td>
                  <td className="num">{Number(l.credit) ? fmt(l.credit) : ""}</td>
                  <td>
                    {idx === 0 && !e.invoiceId && !e.paymentId && (
                      <form action={deleteJournalEntry.bind(null, e.id)}>
                        <ConfirmButton message="Ta fshij këtë regjistrim?">Fshi</ConfirmButton>
                      </form>
                    )}
                  </td>
                </tr>
              )),
            )}
            {entries.length === 0 && (
              <tr><td colSpan={7} className="muted">Nuk ka regjistrime në këtë periudhë.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
