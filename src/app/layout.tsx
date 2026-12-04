import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

// Të gjitha faqet lexojnë nga databaza në kohë reale
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Web Ekonomy",
  description: "Program kontabiliteti dhe menaxhimi biznesi",
};

const MENU: [string, string][] = [
  ["/", "Paneli"],
  ["/faturat?lloji=SHITJE", "Faturat e shitjes"],
  ["/faturat?lloji=BLERJE", "Faturat e blerjes"],
  ["/pagesat", "Arka dhe banka"],
  ["/magazina", "Magazina"],
  ["/partneret", "Klientë dhe furnitorë"],
  ["/artikujt", "Artikujt"],
  ["/ditari", "Ditari kontabël"],
  ["/llogarite", "Plani kontabël"],
  ["/raportet", "Raportet"],
  ["/cilesimet", "Të dhënat e firmës"],
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sq">
      <body>
        <div className="shell">
          <aside className="side">
            <div className="brand">Web Ekonomy</div>
            <div className="brand-sub">Kontabilitet dhe menaxhim</div>
            <nav>
              {MENU.map(([href, label]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </nav>
          </aside>
          <main className="main">{children}</main>
        </div>
      </body>
    </html>
  );
}
