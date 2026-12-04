import { prisma } from "@/lib/db";
import { createItem } from "../actions";
import { stockLevels } from "@/lib/reports";
import { NORMAT_TVSH } from "@/lib/accounting";
import { fmt, fmtQty } from "@/lib/money";
import Notice, { type SearchParams } from "@/components/Notice";

export default async function Items({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [items, stock] = await Promise.all([prisma.item.findMany({ orderBy: { code: "asc" } }), stockLevels()]);

  return (
    <>
      <h1>Artikujt</h1>
      <Notice gabim={sp.gabim} ok={sp.ok} />

      <div className="card">
        <form action={createItem} className="form">
          <label>Kodi<input name="code" required /></label>
          <label>Emri<input name="name" required /></label>
          <label>
            Lloji
            <select name="type" defaultValue="MALL">
              <option value="MALL">Mall (ndiqet në magazinë)</option>
              <option value="SHERBIM">Shërbim</option>
            </select>
          </label>
          <label>Njësia<input name="unit" defaultValue="copë" /></label>
          <label>Çmimi i shitjes (pa TVSH)<input name="salePrice" type="number" step="0.01" min="0" defaultValue="0" /></label>
          <label>Çmimi i blerjes (pa TVSH)<input name="purchasePrice" type="number" step="0.01" min="0" defaultValue="0" /></label>
          <label>
            TVSH %
            <select name="vatRate" defaultValue="20">
              {NORMAT_TVSH.map((r) => <option key={r} value={r}>{r}%</option>)}
            </select>
          </label>
          <div><button className="btn">Shto artikull</button></div>
        </form>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kodi</th>
              <th>Emri</th>
              <th>Lloji</th>
              <th>Njësia</th>
              <th className="num">Çmimi shitjes</th>
              <th className="num">Çmimi blerjes</th>
              <th className="num">TVSH</th>
              <th className="num">Gjendja</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td><strong>{i.code}</strong></td>
                <td>{i.name}</td>
                <td className="muted">{i.type === "MALL" ? "Mall" : "Shërbim"}</td>
                <td>{i.unit}</td>
                <td className="num">{fmt(i.salePrice)}</td>
                <td className="num">{fmt(i.purchasePrice)}</td>
                <td className="num">{i.vatRate}%</td>
                <td className="num">{i.type === "MALL" ? fmtQty(stock.get(i.id) ?? 0) : "-"}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={8} className="muted">Nuk ka artikuj.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
