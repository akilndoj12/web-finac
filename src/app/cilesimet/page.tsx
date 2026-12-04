import { prisma } from "@/lib/db";
import { saveCompany } from "../actions";
import Notice, { type SearchParams } from "@/components/Notice";

export default async function Settings({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const c = await prisma.company.findUnique({ where: { id: 1 } });
  return (
    <>
      <h1>Të dhënat e firmës</h1>
      <Notice gabim={sp.gabim} ok={sp.ok} />
      <p className="muted">Këto të dhëna shfaqen në krye të faturave.</p>
      <div className="card">
        <form action={saveCompany} className="form">
          <label>Emri i firmës<input name="name" defaultValue={c?.name ?? ""} required /></label>
          <label>NIPT<input name="nipt" defaultValue={c?.nipt ?? ""} /></label>
          <label>Adresa<input name="address" defaultValue={c?.address ?? ""} /></label>
          <label>Telefoni<input name="phone" defaultValue={c?.phone ?? ""} /></label>
          <label>Email<input name="email" type="email" defaultValue={c?.email ?? ""} /></label>
          <label>Llogaria bankare (IBAN)<input name="bankAccount" defaultValue={c?.bankAccount ?? ""} /></label>
          <div><button className="btn">Ruaj</button></div>
        </form>
      </div>
    </>
  );
}
