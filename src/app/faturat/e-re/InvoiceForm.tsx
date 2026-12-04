"use client";

import { useState } from "react";
import { createInvoice } from "../../actions";
import { lineAmounts, invoiceTotals, NORMAT_TVSH } from "@/lib/accounting";
import { fmt } from "@/lib/money";

type PartnerOpt = { id: number; name: string };
type ItemOpt = { id: number; code: string; name: string; unit: string; price: number; vatRate: number };
type Line = { key: number; itemId: string; description: string; quantity: string; unitPrice: string; vatRate: string };

let nextKey = 1;
const emptyLine = (): Line => ({ key: nextKey++, itemId: "", description: "", quantity: "1", unitPrice: "0", vatRate: "20" });
const toNum = (s: string) => Number(String(s).replace(",", ".")) || 0;

export default function InvoiceForm({
  type,
  today,
  defaultNumber,
  partners,
  items,
}: {
  type: "SHITJE" | "BLERJE";
  today: string;
  defaultNumber: string;
  partners: PartnerOpt[];
  items: ItemOpt[];
}) {
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [error, setError] = useState("");

  const update = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const chooseItem = (key: number, itemId: string) => {
    const item = items.find((i) => String(i.id) === itemId);
    if (!item) return update(key, { itemId: "" });
    update(key, { itemId, description: item.name, unitPrice: String(item.price), vatRate: String(item.vatRate) });
  };

  const parsed = lines.map((l) => ({
    itemId: l.itemId ? Number(l.itemId) : null,
    description: l.description.trim(),
    quantity: toNum(l.quantity),
    unitPrice: toNum(l.unitPrice),
    vatRate: toNum(l.vatRate),
  }));
  const valid = parsed.filter((l) => l.description && l.quantity > 0);
  const totals = invoiceTotals(valid);

  return (
    <form
      action={createInvoice}
      onSubmit={(e) => {
        if (valid.length === 0) {
          e.preventDefault();
          setError("Shto të paktën një rresht me përshkrim dhe sasi.");
        }
      }}
    >
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="lines" value={JSON.stringify(valid)} />

      <div className="card">
        <div className="form">
          <label>
            {type === "SHITJE" ? "Klienti" : "Furnitori"}
            <select name="partnerId" required defaultValue="">
              <option value="" disabled>Zgjidh...</option>
              {partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label>Nr. i faturës<input name="number" defaultValue={defaultNumber} required /></label>
          <label>Data<input name="date" type="date" defaultValue={today} required /></label>
          <label>Afati i pagesës<input name="dueDate" type="date" /></label>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ minWidth: 170 }}>Artikulli</th>
              <th style={{ minWidth: 200 }}>Përshkrimi</th>
              <th className="num" style={{ width: 90 }}>Sasia</th>
              <th className="num" style={{ width: 120 }}>Çmimi pa TVSH</th>
              <th style={{ width: 90 }}>TVSH</th>
              <th className="num">Vlera</th>
              <th className="num">TVSH</th>
              <th className="num">Totali</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, idx) => {
              const a = lineAmounts(parsed[idx]);
              return (
                <tr key={l.key}>
                  <td>
                    <select value={l.itemId} onChange={(e) => chooseItem(l.key, e.target.value)}>
                      <option value="">- pa artikull -</option>
                      {items.map((i) => <option key={i.id} value={i.id}>{i.code} · {i.name}</option>)}
                    </select>
                  </td>
                  <td><input value={l.description} onChange={(e) => update(l.key, { description: e.target.value })} /></td>
                  <td><input type="number" step="0.001" min="0" value={l.quantity} onChange={(e) => update(l.key, { quantity: e.target.value })} /></td>
                  <td><input type="number" step="0.01" min="0" value={l.unitPrice} onChange={(e) => update(l.key, { unitPrice: e.target.value })} /></td>
                  <td>
                    <select value={l.vatRate} onChange={(e) => update(l.key, { vatRate: e.target.value })}>
                      {NORMAT_TVSH.map((r) => <option key={r} value={r}>{r}%</option>)}
                    </select>
                  </td>
                  <td className="num">{fmt(a.net)}</td>
                  <td className="num">{fmt(a.vat)}</td>
                  <td className="num">{fmt(a.total)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn danger small"
                      onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.key !== l.key) : ls))}
                    >
                      ×
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <button type="button" className="btn secondary" onClick={() => setLines((ls) => [...ls, emptyLine()])}>
        + Shto rresht
      </button>

      <div className="card" style={{ marginTop: 16 }}>
        <table className="totals">
          <tbody>
            <tr><td>Vlera pa TVSH</td><td className="num">{fmt(totals.net)} L</td></tr>
            <tr><td>TVSH</td><td className="num">{fmt(totals.vat)} L</td></tr>
            <tr className="total"><td>Totali</td><td className="num">{fmt(totals.total)} L</td></tr>
          </tbody>
        </table>
        <label style={{ marginTop: 12 }}>Shënime<textarea name="notes" rows={2} /></label>
      </div>

      {error && <div className="alert error">{error}</div>}
      <div className="row">
        <button className="btn" name="veprimi" value="posto">Ruaj dhe posto</button>
        <button className="btn secondary" name="veprimi" value="ruaj">Ruaj si draft</button>
      </div>
    </form>
  );
}
