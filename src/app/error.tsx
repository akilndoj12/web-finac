"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <>
      <h1>Ndodhi një gabim</h1>
      <div className="alert error">
        {error.message || "Gabim i papritur."}
        <div className="muted" style={{ marginTop: 6 }}>
          Kontrollo që databaza është e lidhur (DATABASE_URL te .env) dhe që ke nisur <code>npx prisma db push</code>.
        </div>
      </div>
      <button className="btn" onClick={() => reset()}>Provo përsëri</button>
    </>
  );
}
