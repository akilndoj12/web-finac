import { prisma } from "@/lib/db";
import { createAccount } from "../actions";
import { ACCOUNT_TYPE_LABELS } from "@/lib/accounts";
import { normalBalance, round2 } from "@/lib/accounting";
import { fmt } from "@/lib/money";
import Notice, { type SearchParams } from "@/components/Notice";

export default async function Accounts({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [accounts, sums] = await Promise.all([
    prisma.account.findMany({ orderBy: { code: "asc" } }),
    prisma.journalLine.groupBy({ by: ["accountId"], _sum: { debit: true, credit: true } }),
  ]);
  const sumById = new Map(sums.map((s) => [s.accountId, s._sum]));

  return (
    <>
      <h1>Plani kontabël</h1>
      <Notice gabim={sp.gabim} ok={sp.ok} />

      <div className="card">
        <form action={createAccount} className="form">
          <label>Kodi<input name="code" placeholder="p.sh. 6281" required /></label>
          <label>Emri<input name="name" required /></label>
          <label>
            Lloji
            <select name="type" defaultValue="SHPENZIME">
              {Object.entries(ACCOUNT_TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
          <div><button className="btn">Shto llogari</button></div>
        </form>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kodi</th>
              <th>Emri</th>
              <th>Lloji</th>
              <th className="num">Debi</th>
              <th className="num">Kredi</th>
              <th className="num">Gjendja</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((a) => {
              const s = sumById.get(a.id);
              const d = round2(Number(s?.debit ?? 0));
              const c = round2(Number(s?.credit ?? 0));
              return (
                <tr key={a.id}>
                  <td><strong>{a.code}</strong></td>
                  <td>{a.name}</td>
                  <td className="muted">{ACCOUNT_TYPE_LABELS[a.type]}</td>
                  <td className="num">{fmt(d)}</td>
                  <td className="num">{fmt(c)}</td>
                  <td className="num">{fmt(normalBalance(a.type, d, c))}</td>
                </tr>
              );
            })}
            {accounts.length === 0 && (
              <tr><td colSpan={6} className="muted">Plani kontabël është bosh. Nis <code>npm run db:seed</code>.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
