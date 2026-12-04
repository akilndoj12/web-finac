import { accountSums, parsePeriod } from "@/lib/reports";
import { balanceSheet, type ReportLine } from "@/lib/accounting";
import { fmt } from "@/lib/money";
import PeriodFilter from "@/components/PeriodFilter";
import PrintButton from "@/components/PrintButton";
import type { SearchParams } from "@/components/Notice";

function Rows({ lines }: { lines: ReportLine[] }) {
  if (lines.length === 0) return <tr><td colSpan={3} className="muted">-</td></tr>;
  return (
    <>
      {lines.map((l) => (
        <tr key={l.code}><td>{l.code}</td><td>{l.name}</td><td className="num">{fmt(l.amount)}</td></tr>
      ))}
    </>
  );
}

export default async function BalanceSheetPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { nga, deri, to } = parsePeriod(sp);
  // Bilanci merr të gjitha veprimet nga fillimi deri në datën e zgjedhur
  const bs = balanceSheet(await accountSums(null, to));

  return (
    <>
      <div className="spread">
        <h1>Bilanci</h1>
        <PrintButton />
      </div>
      <PeriodFilter nga={nga} deri={deri} onlyTo />

      <h2>Aktivet</h2>
      <div className="table-wrap">
        <table>
          <tbody>
            <Rows lines={bs.assets.lines} />
            <tr className="total"><td colSpan={2}>Totali i aktiveve</td><td className="num">{fmt(bs.totalAssets)}</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Detyrimet dhe kapitali</h2>
      <div className="table-wrap">
        <table>
          <tbody>
            <tr><th colSpan={3}>Detyrimet</th></tr>
            <Rows lines={bs.liabilities.lines} />
            <tr className="total"><td colSpan={2}>Totali i detyrimeve</td><td className="num">{fmt(bs.liabilities.total)}</td></tr>
            <tr><th colSpan={3}>Kapitali</th></tr>
            <Rows lines={bs.equity.lines} />
            <tr><td></td><td>Fitimi / humbja e periudhës</td><td className="num">{fmt(bs.result)}</td></tr>
            <tr className="total">
              <td colSpan={2}>Totali i kapitalit</td>
              <td className="num">{fmt(bs.equity.total + bs.result)}</td>
            </tr>
            <tr className="total">
              <td colSpan={2}>Totali i detyrimeve dhe kapitalit</td>
              <td className="num">{fmt(bs.totalLiabilitiesAndEquity)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {bs.balanced ? (
        <div className="alert success">Bilanci është i barabartë: Aktive = Detyrime + Kapital.</div>
      ) : (
        <div className="alert error">Bilanci nuk barazohet. Kontrollo regjistrimet në ditar.</div>
      )}
    </>
  );
}
