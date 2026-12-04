"use client";

import { useState } from "react";
import { createJournalEntry } from "../../actions";
import { isBalanced, sumDebitCredit, round2 } from "@/lib/accounting";
import { fmt } from "@/lib/money";

type Opt = { id: number; label: string };
type Line = { key: number; accountId: string; partnerId: string; debit: string; credit: string; description: string };

let nextKey = 1;
const emptyLine = (): Line => ({ key: nextKey++, accountId: "", partnerId: "", debit: "", credit: "", description: "" });
const toNum = (s: string) => Number(String(s).replace(",", ".")) || 0;

export default function JournalForm({ today, accounts, partners }: { today: string; accounts: Opt[]; partners: Opt[] }) {
  const [lines, setLines] = useState<Line[]>([emptyLine(), emptyLine()]);
  const update = (key: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));

  const parsed = lines
    .map((l) => ({
      accountId: Number(l.accountId) || 0,
      partnerId: l.partnerId ? Number(l.partnerId) : null,
      debit: round2(toNum(l.debit)),
      credit: round2(toNum(l.credit)),
      description: l.description,
    }))
    .filter((l) => l.accountId && (l.debit > 0 || l.credit > 0));
  const { debit, credit } = sumDebitCredit(parsed);
  const ok = parsed.length >= 2 && isBalanced(parsed);

  return (
    <form action={createJournalEntry}>
      <input type="hidden" name="lines" value={JSON.stringify(parsed)} />
      <div className="card">
        <div className="form">
          <label>Data<input type="date" name="date" defaultValue={today} required /></label>
          <label style={{ gridColumn: "span 2" }}>Përshkrimi<input name="description" required /></label>
          <label>Referenca<input name="reference" placeholder="opsionale" /></label>
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th style={{ minWidth: 240 }}>Llogaria</th>
              <th style={{ minWidth: 160 }}>Partneri</th>
              <th className="num" style={{ width: 140 }}>Debi</th>
              <th className="num" style={{ width: 140 }}>Kredi</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.key}>
                <td>
                  <select value={l.accountId} onChange={(e) => update(l.key, { accountId: e.target.value })}>
                    <option value="">Zgjidh llogarinë...</option>
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
                  </select>
                </td>
                <td>
                  <select value={l.partnerId} onChange={(e) => update(l.key, { partnerId: e.target.value })}>
                    <option value="">-</option>
                    {partners.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                  </select>
                </td>
                <td>
                  <input type="number" step="0.01" min="0" value={l.debit}
                    onChange={(e) => update(l.key, { debit: e.target.value, credit: e.target.value ? "" : l.credit })} />
                </td>
                <td>
                  <input type="number" step="0.01" min="0" value={l.credit}
                    onChange={(e) => update(l.key, { credit: e.target.value, debit: e.target.value ? "" : l.debit })} />
                </td>
                <td>
                  <button type="button" className="btn danger small"
                    onClick={() => setLines((ls) => (ls.length > 2 ? ls.filter((x) => x.key !== l.key) : ls))}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="total">
              <td colSpan={2}>
                Totali {ok ? <span className="pos">✓ i balancuar</span> : <span className="neg">Diferenca: {fmt(round2(debit - credit))}</span>}
              </td>
              <td className="num">{fmt(debit)}</td>
              <td className="num">{fmt(credit)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="row">
        <button type="button" className="btn secondary" onClick={() => setLines((ls) => [...ls, emptyLine()])}>
          + Shto rresht
        </button>
        <button className="btn" disabled={!ok}>Ruaj regjistrimin</button>
      </div>
    </form>
  );
}
