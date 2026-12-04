import { accountSums, parsePeriod } from "@/lib/reports";
import { trialBalance } from "@/lib/accounting";
import { fmt } from "@/lib/money";
import PeriodFilter from "@/components/PeriodFilter";
import PrintButton from "@/components/PrintButton";
import type { SearchParams } from "@/components/Notice";

export default async function TrialBalancePage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { nga, deri, from, to } = parsePeriod(sp);
  const tb = trialBalance(await accountSums(from, to));

  return (
    <>
      <div className="spread">
        <h1>Bilanci i verifikimit</h1>
        <PrintButton />
      </div>
      <PeriodFilter nga={nga} deri={deri} />
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Llogaria</th>
              <th>Emri</th>
              <th className="num">Qarkullimi Debi</th>
              <th className="num">Qarkullimi Kredi</th>
              <th className="num">Gjendja Debi</th>
              <th className="num">Gjendja Kredi</th>
            </tr>
          </thead>
          <tbody>
            {tb.rows.map((r) => (
              <tr key={r.code}>
                <td><strong>{r.code}</strong></td>
                <td>{r.name}</td>
                <td className="num">{fmt(r.debit)}</td>
                <td className="num">{fmt(r.credit)}</td>
                <td className="num">{r.balanceDebit ? fmt(r.balanceDebit) : ""}</td>
                <td className="num">{r.balanceCredit ? fmt(r.balanceCredit) : ""}</td>
              </tr>
            ))}
            {tb.rows.length === 0 && <tr><td colSpan={6} className="muted">Nuk ka lëvizje në këtë periudhë.</td></tr>}
          </tbody>
          <tfoot>
            <tr className="total">
              <td colSpan={2}>Totali</td>
              <td className="num">{fmt(tb.totalDebit)}</td>
              <td className="num">{fmt(tb.totalCredit)}</td>
              <td className="num">{fmt(tb.totalBalanceDebit)}</td>
              <td className="num">{fmt(tb.totalBalanceCredit)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      {Math.abs(tb.totalDebit - tb.totalCredit) >= 0.01 && (
        <div className="alert error">Kujdes: totali Debi nuk është i barabartë me totalin Kredi.</div>
      )}
    </>
  );
}
