import { prisma } from "@/lib/db";
import { isoDate } from "@/lib/money";
import InvoiceForm from "./InvoiceForm";
import Notice, { type SearchParams } from "@/components/Notice";

export default async function NewInvoice({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const type = sp.lloji === "BLERJE" ? "BLERJE" : "SHITJE";
  const year = new Date().getFullYear();

  const [partners, items, countThisYear] = await Promise.all([
    prisma.partner.findMany({
      where: { type: { in: type === "SHITJE" ? ["KLIENT", "TE_DY"] : ["FURNITOR", "TE_DY"] } },
      orderBy: { name: "asc" },
    }),
    prisma.item.findMany({ orderBy: { code: "asc" } }),
    prisma.invoice.count({
      where: { type, date: { gte: new Date(year, 0, 1), lt: new Date(year + 1, 0, 1) } },
    }),
  ]);

  return (
    <>
      <h1>{type === "SHITJE" ? "Faturë e re shitjeje" : "Faturë e re blerjeje"}</h1>
      <Notice gabim={sp.gabim} />
      {partners.length === 0 && (
        <div className="alert error">
          Nuk ka {type === "SHITJE" ? "klientë" : "furnitorë"}. Shtoji te faqja &quot;Klientë dhe furnitorë&quot;.
        </div>
      )}
      <InvoiceForm
        type={type}
        today={isoDate()}
        // Për blerjet numrin e vendos furnitori, ndaj e lëmë bosh
        defaultNumber={type === "SHITJE" ? `${countThisYear + 1}/${year}` : ""}
        partners={partners.map((p) => ({ id: p.id, name: p.nipt ? `${p.name} (${p.nipt})` : p.name }))}
        items={items.map((i) => ({
          id: i.id,
          code: i.code,
          name: i.name,
          unit: i.unit,
          price: Number(type === "SHITJE" ? i.salePrice : i.purchasePrice),
          vatRate: i.vatRate,
        }))}
      />
    </>
  );
}
