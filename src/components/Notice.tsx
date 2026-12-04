/** Shfaq mesazhin e gabimit (?gabim=...) ose të suksesit (?ok=1) që vjen pas një veprimi. */
export default function Notice({ gabim, ok }: { gabim?: string; ok?: string }) {
  if (gabim) return <div className="alert error">{gabim}</div>;
  if (ok) return <div className="alert success">U ruajt me sukses.</div>;
  return null;
}

export type SearchParams = Promise<Record<string, string | undefined>>;
