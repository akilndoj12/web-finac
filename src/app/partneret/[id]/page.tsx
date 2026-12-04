import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { round2 } from "@/lib/accounting";
import { fmt, fmtDate } from "@/lib/money";

// Kartela e partnerit: të gjitha lëvizjet në llogaritë 411 / 401
export default async function PartnerCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const partner = await prisma.partner.findUnique({ where: { id: Number(id) } });
  if (!partner) notFound();

  const lines = await prisma.journalLine.findMany({
    where: { partnerId: partner.id },
    include: { entry: true, account: true },
    orderBy: [{ entry: { date: "asc" } }, { id: "asc" }],
  });

  let balance = 0;
  const rows = lines.map((l) => {
    balance = round2(balance + Number(l.debit) - Number(l.credit));
    return { ...l, balance };
  });

  return (
    <>
      <div className="spread">
        <h1>Kartela: {partner.name}</h1>
        <Link className="btn secondary" href="/partneret">Kthehu</Link>
      </div>
      <div className="card">
        <div>NIPT: {partner.nipt || "-"}</div>
        <div>Adresa: {partner.address || "-"}</div>
        <div>Telefoni: {partner.phone || "-"} {partner.email ? ` · ${partner.email}` : ""}</div>
      </div>

      <p className="muted">
        Gjendja pozitive = partneri na detyrohet. Gjendja negative = ne i detyrohemi partnerit.
      </p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Përshkrimi</th>
              <th>Llogaria</th>
              <th className="num">Debi</th>
              <th className="num">Kredi</th>
              <th className="num">Gjendja</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{fmtDate(r.entry.date)}</td>
                <td>
                  {r.entry.invoiceId ? (
                    <Link href={`/faturat/${r.entry.invoiceId}`}>{r.entry.description}</Link>
                  ) : (
                    r.entry.description
                  )}
                </td>
                <td>{r.account.code}</td>
                <td className="num">{fmt(r.debit)}</td>
                <td className="num">{fmt(r.credit)}</td>
                <td className={`num ${r.balance < 0 ? "neg" : ""}`}>{fmt(r.balance)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="muted">Nuk ka lëvizje për këtë partner.</td></tr>
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="total">
                <td colSpan={5}>Gjendja përfundimtare</td>
                <td className="num">{fmt(balance)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </>
  );
}
