import Link from "next/link";
import { prisma } from "@/lib/db";
import { createPartner } from "../actions";
import { partnerBalances } from "@/lib/reports";
import { KODET } from "@/lib/accounting";
import { fmt } from "@/lib/money";
import Notice, { type SearchParams } from "@/components/Notice";

const TYPE_LABELS = { KLIENT: "Klient", FURNITOR: "Furnitor", TE_DY: "Klient dhe furnitor" } as const;

export default async function Partners({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = sp.q?.trim();
  const [partners, receivables, payables] = await Promise.all([
    prisma.partner.findMany({
      where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { nipt: { contains: q, mode: "insensitive" } }] } : {},
      orderBy: { name: "asc" },
    }),
    partnerBalances(KODET.KLIENTE),
    partnerBalances(KODET.FURNITORE),
  ]);

  return (
    <>
      <h1>Klientë dhe furnitorë</h1>
      <Notice gabim={sp.gabim} ok={sp.ok} />

      <div className="card">
        <form action={createPartner} className="form">
          <label>Emri<input name="name" required /></label>
          <label>NIPT<input name="nipt" /></label>
          <label>Adresa<input name="address" /></label>
          <label>Telefoni<input name="phone" /></label>
          <label>Email<input name="email" type="email" /></label>
          <label>
            Lloji
            <select name="type" defaultValue="KLIENT">
              <option value="KLIENT">Klient</option>
              <option value="FURNITOR">Furnitor</option>
              <option value="TE_DY">Klient dhe furnitor</option>
            </select>
          </label>
          <div><button className="btn">Shto partner</button></div>
        </form>
      </div>

      <form className="row" style={{ marginBottom: 12 }}>
        <input name="q" placeholder="Kërko me emër ose NIPT" defaultValue={q ?? ""} style={{ maxWidth: 320 }} />
        <button className="btn secondary">Kërko</button>
      </form>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Emri</th>
              <th>NIPT</th>
              <th>Lloji</th>
              <th>Telefoni</th>
              <th className="num">Na detyrohet (411)</th>
              <th className="num">I detyrohemi (401)</th>
            </tr>
          </thead>
          <tbody>
            {partners.map((p) => (
              <tr key={p.id}>
                <td><Link href={`/partneret/${p.id}`}>{p.name}</Link></td>
                <td>{p.nipt}</td>
                <td className="muted">{TYPE_LABELS[p.type]}</td>
                <td>{p.phone}</td>
                <td className="num">{fmt(receivables.get(p.id) ?? 0)}</td>
                <td className="num">{fmt(-(payables.get(p.id) ?? 0))}</td>
              </tr>
            ))}
            {partners.length === 0 && (
              <tr><td colSpan={6} className="muted">Nuk ka partnerë.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
