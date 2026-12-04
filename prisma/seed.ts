// Mbush databazën me planin kontabël bazë dhe disa të dhëna shembull.
// Nis me: npm run db:seed
import { PrismaClient } from "@prisma/client";
import { DEFAULT_ACCOUNTS } from "../src/lib/accounts";

const prisma = new PrismaClient();

async function main() {
  for (const a of DEFAULT_ACCOUNTS) {
    await prisma.account.upsert({ where: { code: a.code }, update: {}, create: a });
  }
  console.log(`✔ Plani kontabël: ${DEFAULT_ACCOUNTS.length} llogari`);

  await prisma.company.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, name: "Firma ime sh.p.k.", nipt: "L00000000A", address: "Tiranë, Shqipëri" },
  });

  if ((await prisma.partner.count()) === 0) {
    await prisma.partner.createMany({
      data: [
        { name: "Klient Shembull sh.p.k.", nipt: "K11111111A", address: "Tiranë", type: "KLIENT" },
        { name: "Furnitor Shembull sh.p.k.", nipt: "J22222222B", address: "Durrës", type: "FURNITOR" },
      ],
    });
    console.log("✔ Partnerë shembull");
  }

  if ((await prisma.item.count()) === 0) {
    await prisma.item.createMany({
      data: [
        { code: "A001", name: "Laptop 15\"", unit: "copë", type: "MALL", salePrice: 85000, purchasePrice: 70000, vatRate: 20 },
        { code: "A002", name: "Printer laser", unit: "copë", type: "MALL", salePrice: 25000, purchasePrice: 19000, vatRate: 20 },
        { code: "S001", name: "Shërbim instalimi", unit: "orë", type: "SHERBIM", salePrice: 3000, purchasePrice: 0, vatRate: 20 },
      ],
    });
    console.log("✔ Artikuj shembull");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
