import { accountSums, parsePeriod } from "@/lib/reports";
import { incomeStatement, type ReportLine } from "@/lib/accounting";
import { fmt } from "@/lib/money";
import PeriodFilter from "@/components/PeriodFilter";
import PrintButton from "@/components/PrintButton";
import type { SearchParams } from "@/components/Notice";

function Section({ title, lines, total }: { title: string; lines: ReportLine[]; total: number }) {
  return (
    <>
      <tr><th colSpan={2}>{title}</th><th></th></tr>
      {lines.map((l) => (
        <tr key={l.code}><td>{l.code}</td><td>{l.name}</td><td className="num">{fmt(l.amount)}</td></tr>
      ))}
      {lines.length === 0 && <tr><td colSpan={3} className="muted">-</td></tr>}
      <tr className="total"><td colSpan={2}>Totali {title.toLowerCase()}</td><td className="num">{fmt(total)}</td></tr>
    </>
  );
}

export default async function IncomeStatementPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { nga, deri, from, to } = parsePeriod(sp);
  const pl = incomeStatement(await accountSums(from, to));

  return (
    <>
      <div className="spread">
        <h1>Pasqyra e fitimit ose humbjes</h1>
        <PrintButton />
      </div>
      <PeriodFilter nga={nga} deri={deri} />
      <div className="table-wrap">
        <table>
          <tbody>
            <Section title="Të ardhurat" lines={pl.revenues.lines} total={pl.revenues.total} />
            <Section title="Shpenzimet" lines={pl.expenses.lines} total={pl.expenses.total} />
            <tr className="total">
              <td colSpan={2}>{pl.result >= 0 ? "FITIMI para tatimit" : "HUMBJA"}</td>
              <td className={`num ${pl.result >= 0 ? "pos" : "neg"}`}>{fmt(pl.result)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </>
  );
}
