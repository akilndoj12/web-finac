import Link from "next/link";
import { prisma } from "@/lib/db";
import { accountBalance } from "@/lib/reports";
import { KODET } from "@/lib/accounting";
import { fmt, fmtDate } from "@/lib/money";

export default async function Dashboard() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [company, salesMonth, purchasesMonth, arka, banka, klientet, furnitoret, drafts, recent] = await Promise.all([
    prisma.company.findUnique({ where: { id: 1 } }),
    prisma.invoice.aggregate({ where: { type: "SHITJE", status: "POSTUAR", date: { gte: monthStart } }, _sum: { total: true } }),
    prisma.invoice.aggregate({ where: { type: "BLERJE", status: "POSTUAR", date: { gte: monthStart } }, _sum: { total: true } }),
    accountBalance(KODET.ARKA),
    accountBalance(KODET.BANKA),
    accountBalance(KODET.KLIENTE),
    accountBalance(KODET.FURNITORE),
    prisma.invoice.count({ where: { status: "DRAFT" } }),
    prisma.invoice.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }], take: 8, include: { partner: true } }),
  ]);

  const stats: [string, number][] = [
    ["Shitjet e këtij muaji", Number(salesMonth._sum.total ?? 0)],
    ["Blerjet e këtij muaji", Number(purchasesMonth._sum.total ?? 0)],
    ["Gjendja e arkës", arka],
    ["Gjendja e bankës", banka],
    ["Klientët na detyrohen", klientet],
    ["U detyrohemi furnitorëve", -furnitoret],
  ];

  return (
    <>
      <div className="spread">
        <h1>{company?.name ?? "Paneli"}</h1>
        <div className="row">
          <Link className="btn" href="/faturat/e-re?lloji=SHITJE">+ Faturë shitjeje</Link>
          <Link className="btn secondary" href="/faturat/e-re?lloji=BLERJE">+ Faturë blerjeje</Link>
          <Link className="btn secondary" href="/pagesat">+ Pagesë</Link>
        </div>
      </div>

      {!company && (
        <div className="alert error">
          Databaza është bosh. Nis <code>npm run db:seed</code> për planin kontabël, pastaj plotëso{" "}
          <Link href="/cilesimet">të dhënat e firmës</Link>.
        </div>
      )}

      <div className="grid">
        {stats.map(([label, value]) => (
          <div className="stat" key={label}>
            <div className="label">{label}</div>
            <div className="value">{fmt(value)} L</div>
          </div>
        ))}
      </div>

      {drafts > 0 && (
        <div className="alert error">
          Ke {drafts} fatura në draft që nuk janë postuar ende në kontabilitet.
        </div>
      )}

      <h2>Faturat e fundit</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Lloji</th>
              <th>Nr.</th>
              <th>Partneri</th>
              <th className="num">Totali</th>
              <th>Statusi</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((i) => (
              <tr key={i.id}>
                <td>{fmtDate(i.date)}</td>
                <td>{i.type === "SHITJE" ? "Shitje" : "Blerje"}</td>
                <td><Link href={`/faturat/${i.id}`}>{i.number}</Link></td>
                <td>{i.partner.name}</td>
                <td className="num">{fmt(i.total)}</td>
                <td>
                  <span className={`badge ${i.status === "POSTUAR" ? "ok" : "draft"}`}>
                    {i.status === "POSTUAR" ? "Postuar" : "Draft"}
                  </span>
                </td>
              </tr>
            ))}
            {recent.length === 0 && (
              <tr><td colSpan={6} className="muted">Ende nuk ka fatura.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
