# Web Ekonomy

Program kontabiliteti dhe menaxhimi biznesi për bizneset shqiptare, në stilin e Alpha Web, Financa 5 dhe Bilanc Web.

**Teknologjitë:** Next.js 15 (React, TypeScript) · PostgreSQL · Prisma

## Çfarë bën versioni 0.1

| Moduli | Përshkrimi |
|---|---|
| **Paneli** | Shitjet dhe blerjet e muajit, gjendja e arkës dhe e bankës, detyrimet e klientëve dhe ndaj furnitorëve |
| **Faturat e shitjes / blerjes** | Faturë me rreshta, TVSH 20 / 10 / 6 / 0 %, draft ose e postuar, printim / PDF |
| **Postimi automatik** | Çdo faturë e postuar krijon vetë regjistrimin kontabël (shih më poshtë) dhe lëviz magazinën |
| **Arka dhe banka** | Arkëtime dhe pagesa, me partner (mbyll 411/401) ose direkt në një llogari shpenzimi |
| **Magazina** | Gjendja e mallrave, vlera, lëvizjet, rregullime inventari |
| **Klientë dhe furnitorë** | Lista me NIPT, gjendja e secilit dhe kartela e partnerit |
| **Artikujt** | Mallra dhe shërbime me çmim shitjeje, blerjeje dhe normë TVSH |
| **Ditari kontabël** | Të gjitha regjistrimet, plus regjistrime manuale (kapitali, pagat, amortizimi...) me kontroll Debi = Kredi |
| **Plani kontabël** | Plan bazë sipas klasave shqiptare 1–7, mund të shtosh llogari |
| **Raportet** | Bilanci i verifikimit, Fitim-humbja, Bilanci, Libri i shitjeve, Libri i blerjeve |

### Si postohen dokumentet

| Dokumenti | Debi | Kredi |
|---|---|---|
| Faturë shitjeje | 411 Klientë (totali) | 707 Shitje mallrash / 704 Shitje shërbimesh (neto), 4457 TVSH e mbledhur |
| Faturë blerjeje | 607 Blerje mallrash / 628 Shërbime (neto), 4456 TVSH e zbritshme | 401 Furnitorë (totali) |
| Arkëtim nga klienti | 531 Arka / 512 Banka | 411 Klientë |
| Pagesë furnitori | 401 Furnitorë | 531 Arka / 512 Banka |

> Blerjet e mallrave regjistrohen në shpenzime (607), sipas metodës së inventarit periodik. Magazina ndjek sasitë.
> Plani kontabël është i thjeshtuar: kontrolloje me një kontabilist para përdorimit real.

## Si ta nisësh në kompjuter

Të duhen **Node.js 22.18+** dhe një databazë **PostgreSQL**. Mund të përdorësh PostgreSQL lokal, ose një databazë falas në [Supabase](https://supabase.com) ose [Neon](https://neon.tech).

```bash
git clone https://github.com/akilndoj12/web-ekonomy.git
cd web-ekonomy
npm install

# 1. Krijo skedarin .env dhe vendos DATABASE_URL
cp .env.example .env

# 2. Krijo tabelat në databazë
npx prisma db push

# 3. Mbush planin kontabël dhe disa të dhëna shembull
npm run db:seed

# 4. Nise
npm run dev
```

Hape te shfletuesi: http://localhost:3000

Komanda të tjera:

- `npm test`: teston logjikën kontabël (postimet, TVSH-në, bilancin)
- `npm run db:studio`: shfaq databazën në shfletues
- `npm run build && npm start`: versioni për prodhim

### Publikimi online

1. Krijo databazën në Supabase ose Neon dhe kopjo connection string.
2. Lidhe repon me [Vercel](https://vercel.com) dhe vendos `DATABASE_URL` te Environment Variables.
3. Nga kompjuteri yt, me `.env` që tregon te databaza online, nis `npx prisma db push` dhe `npm run db:seed`.

> ⚠️ Versioni 0.1 nuk ka ende hyrje me fjalëkalim. Mos e publiko me të dhëna reale para se të shtohet moduli i përdoruesve.

## Struktura e projektit

```
prisma/
  schema.prisma          Tabelat e databazës
  seed.ts                Plani kontabël dhe të dhëna shembull
src/lib/
  accounting.ts          Logjika kontabël (TVSH, postimet, raportet), pa databazë
  accounting.test.ts     Testet
  posting.ts             Postimi i faturave dhe pagesave në databazë
  reports.ts             Pyetjet për raportet
  accounts.ts            Plani kontabël bazë
src/app/
  actions.ts             Të gjitha veprimet e formularëve (server actions)
  faturat/ pagesat/ magazina/ partneret/ artikujt/ ditari/ llogarite/ raportet/ cilesimet/
```

## Hapat e ardhshëm

- [ ] Hyrje me përdorues dhe fjalëkalim, me role (administrator, kontabilist, shitës)
- [ ] Disa firma në një llogari (SaaS)
- [ ] Ndryshimi i faturave në draft
- [ ] Pagat: listëpagesa, sigurimet shoqërore dhe shëndetësore, TAP
- [ ] Fiskalizimi i faturave me sistemin e Tatimeve (NIVF / NSLF, e-Faturë)
- [ ] Eksport në Excel dhe PDF për raportet
- [ ] Aktivet afatgjata dhe amortizimi automatik
- [ ] Mbyllja e TVSH-së dhe e vitit financiar
