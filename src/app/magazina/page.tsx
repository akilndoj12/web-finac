import Link from "next/link";
import { prisma } from "@/lib/db";
import { createStockAdjustment } from "../actions";
import { stockLevels } from "@/lib/reports";
import { round2 } from "@/lib/accounting";
import { fmt, fmtDate, fmtQty, isoDate } from "@/lib/money";
import Notice, { type SearchParams } from "@/components/Notice";

export default async function Stock({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const [items, levels, movements] = await Promise.all([
    prisma.item.findMany({ where: { type: "MALL" }, orderBy: { code: "asc" } }),
    stockLevels(),
    prisma.stockMovement.findMany({
      include: { item: true },
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: 50,
    }),
  ]);

  const rows = items.map((i) => {
    const qty = levels.get(i.id) ?? 0;
    return { ...i, qty, value: round2(qty * Number(i.purchasePrice)) };
  });
  const totalValue = round2(rows.reduce((a, r) => a + r.value, 0));

  return (
    <>
      <h1>Magazina</h1>
      <Notice gabim={sp.gabim} ok={sp.ok} />
      <p className="muted">
        Sasitë ndryshojnë automatikisht kur postohen faturat e blerjes (+) dhe të shitjes (−).
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Kodi</th>
              <th>Artikulli</th>
              <th>Njësia</th>
              <th className="num">Gjendja</th>
              <th className="num">Kosto e fundit</th>
              <th className="num">Vlera</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.code}</td>
                <td>{r.name}</td>
                <td>{r.unit}</td>
                <td className={`num ${r.qty < 0 ? "neg" : ""}`}>{fmtQty(r.qty)}</td>
                <td className="num">{fmt(r.purchasePrice)}</td>
                <td className="num">{fmt(r.value)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="muted">Nuk ka artikuj të llojit &quot;Mall&quot;. <Link href="/artikujt">Shto artikuj</Link>.</td></tr>
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="total"><td colSpan={5}>Vlera totale e magazinës</td><td className="num">{fmt(totalValue)}</td></tr>
            </tfoot>
          )}
        </table>
      </div>

      <h2>Rregullim inventari</h2>
      <div className="card">
        <form action={createStockAdjustment} className="form">
          <label>Data<input type="date" name="date" defaultValue={isoDate()} /></label>
          <label>
            Artikulli
            <select name="itemId" required defaultValue="">
              <option value="" disabled>Zgjidh...</option>
              {items.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
            </select>
          </label>
          <label>Sasia (+ hyrje / − dalje)<input type="number" step="0.001" name="quantity" required /></label>
          <label>Shënim<input name="note" placeholder="p.sh. Gjendja fillestare, dëmtim" /></label>
          <div><button className="btn">Regjistro</button></div>
        </form>
      </div>

      <h2>Lëvizjet e fundit</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Data</th><th>Artikulli</th><th className="num">Sasia</th><th>Dokumenti</th></tr>
          </thead>
          <tbody>
            {movements.map((m) => (
              <tr key={m.id}>
                <td>{fmtDate(m.date)}</td>
                <td>{m.item.code} · {m.item.name}</td>
                <td className={`num ${Number(m.quantity) < 0 ? "neg" : "pos"}`}>{fmtQty(m.quantity)}</td>
                <td>{m.invoiceId ? <Link href={`/faturat/${m.invoiceId}`}>{m.note}</Link> : m.note}</td>
              </tr>
            ))}
            {movements.length === 0 && <tr><td colSpan={4} className="muted">Nuk ka lëvizje.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
