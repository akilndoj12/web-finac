import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { postInvoiceAction, unpostInvoiceAction, deleteInvoiceAction } from "../../actions";
import { fmt, fmtDate, fmtQty } from "@/lib/money";
import Notice, { type SearchParams } from "@/components/Notice";
import ConfirmButton from "@/components/ConfirmButton";
import PrintButton from "@/components/PrintButton";

export default async function InvoiceView({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SearchParams;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const inv = await prisma.invoice.findUnique({
    where: { id: Number(id) },
    include: {
      partner: true,
      lines: { include: { item: true }, orderBy: { id: "asc" } },
      journalEntry: { include: { lines: { include: { account: true } } } },
    },
  });
  if (!inv) notFound();
  const company = await prisma.company.findUnique({ where: { id: 1 } });
  const isSale = inv.type === "SHITJE";
  const posted = inv.status === "POSTUAR";

  return (
    <>
      <div className="spread no-print">
        <Link href={`/faturat?lloji=${inv.type}`}>← {isSale ? "Faturat e shitjes" : "Faturat e blerjes"}</Link>
        <div className="row">
          <PrintButton />
          {posted ? (
            <form action={unpostInvoiceAction.bind(null, inv.id)} className="inline">
              <ConfirmButton message="Të anulohet postimi? Regjistrimi kontabël dhe lëvizjet e magazinës do të fshihen.">
                Anulo postimin
              </ConfirmButton>
            </form>
          ) : (
            <>
              <form action={postInvoiceAction.bind(null, inv.id)} className="inline">
                <button className="btn">Posto në kontabilitet</button>
              </form>
              <form action={deleteInvoiceAction.bind(null, inv.id)} className="inline">
                <ConfirmButton message="Ta fshij këtë faturë?">Fshi</ConfirmButton>
              </form>
            </>
          )}
        </div>
      </div>
      <div className="no-print">
        <Notice gabim={sp.gabim} ok={sp.ok} />
      </div>

      <div className="doc">
        <div className="doc-head">
          <div>
            <div className="doc-title">{isSale ? "FATURË TATIMORE" : "FATURË BLERJEJE"}</div>
            <div>Nr. <strong>{inv.number}</strong></div>
            <div>Data: {fmtDate(inv.date)}</div>
            {inv.dueDate && <div>Afati i pagesës: {fmtDate(inv.dueDate)}</div>}
            <div className="no-print" style={{ marginTop: 6 }}>
              <span className={`badge ${posted ? "ok" : "draft"}`}>{posted ? "Postuar" : "Draft"}</span>
            </div>
          </div>
          <div>
            <div className="muted">{isSale ? "Shitësi" : "Blerësi"}</div>
            <strong>{company?.name}</strong>
            <div>NIPT: {company?.nipt}</div>
            <div>{company?.address}</div>
            {company?.bankAccount && <div>IBAN: {company.bankAccount}</div>}
          </div>
          <div>
            <div className="muted">{isSale ? "Blerësi" : "Shitësi (furnitori)"}</div>
            <strong>
              <Link href={`/partneret/${inv.partner.id}`}>{inv.partner.name}</Link>
            </strong>
            <div>NIPT: {inv.partner.nipt}</div>
            <div>{inv.partner.address}</div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Përshkrimi</th>
              <th>Njësia</th>
              <th className="num">Sasia</th>
              <th className="num">Çmimi</th>
              <th className="num">Vlera</th>
              <th className="num">TVSH</th>
              <th className="num">Totali</th>
            </tr>
          </thead>
          <tbody>
            {inv.lines.map((l, idx) => (
              <tr key={l.id}>
                <td>{idx + 1}</td>
                <td>{l.item ? `${l.item.code} · ` : ""}{l.description}</td>
                <td>{l.item?.unit ?? ""}</td>
                <td className="num">{fmtQty(l.quantity)}</td>
                <td className="num">{fmt(l.unitPrice)}</td>
                <td className="num">{fmt(l.net)}</td>
                <td className="num">{fmt(l.vat)} ({l.vatRate}%)</td>
                <td className="num">{fmt(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <table className="totals" style={{ marginTop: 12 }}>
          <tbody>
            <tr><td>Vlera pa TVSH</td><td className="num">{fmt(inv.netTotal)} L</td></tr>
            <tr><td>TVSH</td><td className="num">{fmt(inv.vatTotal)} L</td></tr>
            <tr className="total"><td>Totali për t&apos;u paguar</td><td className="num">{fmt(inv.total)} L</td></tr>
          </tbody>
        </table>
        {inv.notes && <p>Shënime: {inv.notes}</p>}
      </div>

      {inv.journalEntry && (
        <div className="no-print">
          <h2>Regjistrimi kontabël</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Llogaria</th><th className="num">Debi</th><th className="num">Kredi</th></tr>
              </thead>
              <tbody>
                {inv.journalEntry.lines.map((l) => (
                  <tr key={l.id}>
                    <td>{l.account.code} · {l.account.name}</td>
                    <td className="num">{Number(l.debit) ? fmt(l.debit) : ""}</td>
                    <td className="num">{Number(l.credit) ? fmt(l.credit) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
