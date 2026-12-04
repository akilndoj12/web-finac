import Link from "next/link";
import { prisma } from "@/lib/db";
import { fmt, fmtDate } from "@/lib/money";
import Notice, { type SearchParams } from "@/components/Notice";

export default async function Invoices({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const type = sp.lloji === "BLERJE" ? "BLERJE" : "SHITJE";
  const invoices = await prisma.invoice.findMany({
    where: { type },
    include: { partner: true },
    orderBy: [{ date: "desc" }, { id: "desc" }],
    take: 200,
  });
  const title = type === "SHITJE" ? "Faturat e shitjes" : "Faturat e blerjes";

  return (
    <>
      <div className="spread">
        <h1>{title}</h1>
        <Link className="btn" href={`/faturat/e-re?lloji=${type}`}>+ Faturë e re</Link>
      </div>
      <Notice gabim={sp.gabim} />
      <div className="tabs">
        <Link href="/faturat?lloji=SHITJE" className={type === "SHITJE" ? "active" : ""}>Shitje</Link>
        <Link href="/faturat?lloji=BLERJE" className={type === "BLERJE" ? "active" : ""}>Blerje</Link>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Nr.</th>
              <th>{type === "SHITJE" ? "Klienti" : "Furnitori"}</th>
              <th>NIPT</th>
              <th className="num">Pa TVSH</th>
              <th className="num">TVSH</th>
              <th className="num">Totali</th>
              <th>Statusi</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i) => (
              <tr key={i.id}>
                <td>{fmtDate(i.date)}</td>
                <td><Link href={`/faturat/${i.id}`}>{i.number}</Link></td>
                <td>{i.partner.name}</td>
                <td>{i.partner.nipt}</td>
                <td className="num">{fmt(i.netTotal)}</td>
                <td className="num">{fmt(i.vatTotal)}</td>
                <td className="num"><strong>{fmt(i.total)}</strong></td>
                <td>
                  <span className={`badge ${i.status === "POSTUAR" ? "ok" : "draft"}`}>
                    {i.status === "POSTUAR" ? "Postuar" : "Draft"}
                  </span>
                </td>
              </tr>
            ))}
            {invoices.length === 0 && (
              <tr><td colSpan={8} className="muted">Ende nuk ka fatura.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
