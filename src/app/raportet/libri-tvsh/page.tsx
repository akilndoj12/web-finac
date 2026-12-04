import Link from "next/link";
import { prisma } from "@/lib/db";
import { parsePeriod } from "@/lib/reports";
import { round2 } from "@/lib/accounting";
import { fmt, fmtDate } from "@/lib/money";
import PeriodFilter from "@/components/PeriodFilter";
import PrintButton from "@/components/PrintButton";
import type { SearchParams } from "@/components/Notice";

export default async function VatBook({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const type = sp.lloji === "BLERJE" ? "BLERJE" : "SHITJE";
  // Si parazgjedhje: muaji aktual
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const { nga, deri, from, to } = parsePeriod({
    nga: sp.nga || `${now.getFullYear()}-${m}-01`,
    deri: sp.deri || `${now.getFullYear()}-${m}-${lastDay}`,
  });

  const invoices = await prisma.invoice.findMany({
    where: { type, status: "POSTUAR", date: { gte: from, lte: to } },
    include: { partner: true, lines: true },
    orderBy: [{ date: "asc" }, { id: "asc" }],
  });

  // Ndarja sipas normës së TVSH-së
  const byRate = new Map<number, { net: number; vat: number }>();
  for (const inv of invoices) {
    for (const l of inv.lines) {
      const r = byRate.get(l.vatRate) ?? { net: 0, vat: 0 };
      r.net = round2(r.net + Number(l.net));
      r.vat = round2(r.vat + Number(l.vat));
      byRate.set(l.vatRate, r);
    }
  }
  const total = (k: "netTotal" | "vatTotal" | "total") => round2(invoices.reduce((a, i) => a + Number(i[k]), 0));
  const title = type === "SHITJE" ? "Libri i shitjeve" : "Libri i blerjeve";

  return (
    <>
      <div className="spread">
        <h1>{title}</h1>
        <PrintButton />
      </div>
      <div className="tabs no-print">
        <Link href={`/raportet/libri-tvsh?lloji=SHITJE&nga=${nga}&deri=${deri}`} className={type === "SHITJE" ? "active" : ""}>Shitjet</Link>
        <Link href={`/raportet/libri-tvsh?lloji=BLERJE&nga=${nga}&deri=${deri}`} className={type === "BLERJE" ? "active" : ""}>Blerjet</Link>
      </div>
      <PeriodFilter nga={nga} deri={deri} extra={<input type="hidden" name="lloji" value={type} />} />

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Nr.</th>
              <th>Data</th>
              <th>Nr. faturës</th>
              <th>{type === "SHITJE" ? "Blerësi" : "Shitësi"}</th>
              <th>NIPT</th>
              <th className="num">Vlera pa TVSH</th>
              <th className="num">TVSH</th>
              <th className="num">Totali</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i, idx) => (
              <tr key={i.id}>
                <td>{idx + 1}</td>
                <td>{fmtDate(i.date)}</td>
                <td><Link href={`/faturat/${i.id}`}>{i.number}</Link></td>
                <td>{i.partner.name}</td>
                <td>{i.partner.nipt}</td>
                <td className="num">{fmt(i.netTotal)}</td>
                <td className="num">{fmt(i.vatTotal)}</td>
                <td className="num">{fmt(i.total)}</td>
              </tr>
            ))}
            {invoices.length === 0 && <tr><td colSpan={8} className="muted">Nuk ka fatura të postuara në këtë periudhë.</td></tr>}
          </tbody>
          <tfoot>
            <tr className="total">
              <td colSpan={5}>Totali</td>
              <td className="num">{fmt(total("netTotal"))}</td>
              <td className="num">{fmt(total("vatTotal"))}</td>
              <td className="num">{fmt(total("total"))}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <h2>Përmbledhje sipas normës së TVSH-së</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Norma</th><th className="num">Vlera e tatueshme</th><th className="num">TVSH</th></tr></thead>
          <tbody>
            {[...byRate.entries()].sort((a, b) => b[0] - a[0]).map(([rate, v]) => (
              <tr key={rate}><td>{rate}%</td><td className="num">{fmt(v.net)}</td><td className="num">{fmt(v.vat)}</td></tr>
            ))}
            {byRate.size === 0 && <tr><td colSpan={3} className="muted">-</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
