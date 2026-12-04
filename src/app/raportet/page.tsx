import Link from "next/link";

const REPORTS: [string, string, string][] = [
  ["/raportet/bilanci-verifikimit", "Bilanci i verifikimit", "Qarkullimi Debi/Kredi dhe gjendja e çdo llogarie për një periudhë."],
  ["/raportet/fitim-humbje", "Pasqyra e fitimit ose humbjes", "Të ardhurat minus shpenzimet për periudhën e zgjedhur."],
  ["/raportet/bilanci", "Bilanci (pasqyra e pozicionit financiar)", "Aktivet, detyrimet dhe kapitali në një datë."],
  ["/raportet/libri-tvsh?lloji=SHITJE", "Libri i shitjeve", "Faturat e shitjes me vlerën dhe TVSH-në, për deklaratën e TVSH-së."],
  ["/raportet/libri-tvsh?lloji=BLERJE", "Libri i blerjeve", "Faturat e blerjes me vlerën dhe TVSH-në e zbritshme."],
];

export default function Reports() {
  return (
    <>
      <h1>Raportet</h1>
      <div className="grid">
        {REPORTS.map(([href, title, desc]) => (
          <Link key={href} href={href} className="card" style={{ color: "inherit", textDecoration: "none" }}>
            <strong>{title}</strong>
            <p className="muted" style={{ marginBottom: 0 }}>{desc}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
