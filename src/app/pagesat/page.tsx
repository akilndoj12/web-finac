import { prisma } from "@/lib/db";
import { createPayment, deletePayment } from "../actions";
import { accountBalance } from "@/lib/reports";
import { KODET } from "@/lib/accounting";
import { fmt, fmtDate, isoDate } from "@/lib/money";
import Notice, { type SearchParams } from "@/components/Notice";
import ConfirmButton from "@/components/ConfirmButton";

export default async function Payments({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [payments, partners, accounts, arka, banka] = await Promise.all([
    prisma.payment.findMany({
      include: { partner: true, counterAccount: true },
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: 200,
    }),
    prisma.partner.findMany({ orderBy: { name: "asc" } }),
    prisma.account.findMany({ orderBy: { code: "asc" } }),
    accountBalance(KODET.ARKA),
    accountBalance(KODET.BANKA),
  ]);

  return (
    <>
      <h1>Arka dhe banka</h1>
      <Notice gabim={sp.gabim} ok={sp.ok} />

      <div className="grid">
        <div className="stat"><div className="label">Gjendja e arkës (531)</div><div className="value">{fmt(arka)} L</div></div>
        <div className="stat"><div className="label">Gjendja e bankës (512)</div><div className="value">{fmt(banka)} L</div></div>
      </div>

      <div className="card">
        <form action={createPayment} className="form">
          <label>Data<input name="date" type="date" defaultValue={isoDate()} required /></label>
          <label>
            Veprimi
            <select name="direction" defaultValue="ARKETIM">
              <option value="ARKETIM">Arkëtim (hyrje parash)</option>
              <option value="PAGESE">Pagesë (dalje parash)</option>
            </select>
          </label>
          <label>
            Mënyra
            <select name="method" defaultValue="ARKE">
              <option value="ARKE">Arkë (cash)</option>
              <option value="BANKE">Bankë</option>
            </select>
          </label>
          <label>Shuma<input name="amount" type="number" step="0.01" min="0.01" required /></label>
          <label>
            Partneri
            <select name="partnerId" defaultValue="">
              <option value="">- pa partner -</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>
            Llogaria kundërparti
            <select name="counterAccountId" defaultValue="">
              <option value="">Automatike (411 / 401)</option>
              {accounts
                .filter((a) => a.code !== KODET.ARKA && a.code !== KODET.BANKA)
                .map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}
            </select>
          </label>
          <label style={{ gridColumn: "span 2" }}>Përshkrimi<input name="description" placeholder="p.sh. Arkëtim fatura 12/2026" /></label>
          <div><button className="btn">Regjistro</button></div>
        </form>
        <p className="muted" style={{ marginBottom: 0 }}>
          Me partner dhe llogari automatike: arkëtimi mbyll llogarinë 411 të klientit, pagesa mbyll 401 të furnitorit.
          Për shpenzime pa faturë (p.sh. qira, komision banke) zgjidh llogarinë e shpenzimit.
        </p>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Veprimi</th>
              <th>Mënyra</th>
              <th>Partneri / llogaria</th>
              <th>Përshkrimi</th>
              <th className="num">Shuma</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id}>
                <td>{fmtDate(p.date)}</td>
                <td className={p.direction === "ARKETIM" ? "pos" : "neg"}>
                  {p.direction === "ARKETIM" ? "Arkëtim" : "Pagesë"}
                </td>
                <td>{p.method === "ARKE" ? "Arkë" : "Bankë"}</td>
                <td>
                  {p.partner?.name}
                  {p.counterAccount && <div className="muted">{p.counterAccount.code} · {p.counterAccount.name}</div>}
                </td>
                <td>{p.description}</td>
                <td className="num">{fmt(p.amount)}</td>
                <td>
                  <form action={deletePayment.bind(null, p.id)}>
                    <ConfirmButton message="Ta fshij këtë pagesë dhe regjistrimin kontabël të saj?">Fshi</ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
            {payments.length === 0 && (
              <tr><td colSpan={7} className="muted">Ende nuk ka pagesa.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
