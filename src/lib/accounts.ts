// Plani kontabël bazë (i thjeshtuar, sipas klasave të planit kontabël shqiptar).
// Kontrolloje me kontabilistin tënd dhe shto llogaritë që të duhen te faqja "Plani kontabël".
import type { AccountType } from "./accounting";

export const DEFAULT_ACCOUNTS: { code: string; name: string; type: AccountType }[] = [
  // Klasa 1 - Kapitale
  { code: "101", name: "Kapitali themeltar", type: "KAPITAL" },
  { code: "105", name: "Rezerva", type: "KAPITAL" },
  { code: "108", name: "Fitimi / humbja e mbartur", type: "KAPITAL" },
  { code: "16", name: "Huamarrje afatgjata", type: "DETYRIM" },

  // Klasa 2 - Aktive afatgjata
  { code: "213", name: "Makineri dhe pajisje", type: "AKTIV" },
  { code: "215", name: "Mjete transporti", type: "AKTIV" },
  { code: "218", name: "Pajisje zyre dhe informatike", type: "AKTIV" },
  { code: "281", name: "Amortizimi i akumuluar", type: "AKTIV" },

  // Klasa 3 - Inventarë
  { code: "311", name: "Lëndë të para", type: "AKTIV" },
  { code: "355", name: "Mallra", type: "AKTIV" },

  // Klasa 4 - Llogari të treta
  { code: "401", name: "Furnitorë", type: "DETYRIM" },
  { code: "411", name: "Klientë", type: "AKTIV" },
  { code: "421", name: "Personeli - paga për t'u paguar", type: "DETYRIM" },
  { code: "431", name: "Sigurime shoqërore dhe shëndetësore", type: "DETYRIM" },
  { code: "442", name: "Tatimi mbi të ardhurat personale (TAP)", type: "DETYRIM" },
  { code: "444", name: "Tatimi mbi fitimin", type: "DETYRIM" },
  { code: "4456", name: "TVSH e zbritshme (blerje)", type: "AKTIV" },
  { code: "4457", name: "TVSH e mbledhur (shitje)", type: "DETYRIM" },
  { code: "467", name: "Debitorë dhe kreditorë të tjerë", type: "DETYRIM" },

  // Klasa 5 - Llogari financiare
  { code: "512", name: "Llogari bankare", type: "AKTIV" },
  { code: "531", name: "Arka", type: "AKTIV" },

  // Klasa 6 - Shpenzime
  { code: "601", name: "Blerje lëndë të para", type: "SHPENZIME" },
  { code: "602", name: "Blerje materiale të tjera", type: "SHPENZIME" },
  { code: "607", name: "Blerje mallrash", type: "SHPENZIME" },
  { code: "613", name: "Qira", type: "SHPENZIME" },
  { code: "615", name: "Mirëmbajtje dhe riparime", type: "SHPENZIME" },
  { code: "624", name: "Shpenzime transporti", type: "SHPENZIME" },
  { code: "626", name: "Shpenzime telekomunikacioni", type: "SHPENZIME" },
  { code: "627", name: "Shpenzime bankare", type: "SHPENZIME" },
  { code: "628", name: "Shërbime të tjera nga të tretët", type: "SHPENZIME" },
  { code: "641", name: "Paga dhe shpërblime", type: "SHPENZIME" },
  { code: "644", name: "Sigurime shoqërore dhe shëndetësore", type: "SHPENZIME" },
  { code: "681", name: "Amortizimi", type: "SHPENZIME" },
  { code: "691", name: "Tatimi mbi fitimin", type: "SHPENZIME" },

  // Klasa 7 - Të ardhura
  { code: "701", name: "Shitje produktesh", type: "TE_ARDHURA" },
  { code: "704", name: "Shitje shërbimesh", type: "TE_ARDHURA" },
  { code: "707", name: "Shitje mallrash", type: "TE_ARDHURA" },
  { code: "767", name: "Të ardhura financiare", type: "TE_ARDHURA" },
];

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  AKTIV: "Aktiv",
  DETYRIM: "Detyrim",
  KAPITAL: "Kapital",
  TE_ARDHURA: "Të ardhura",
  SHPENZIME: "Shpenzime",
};
