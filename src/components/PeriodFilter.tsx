/** Filtër periudhe (GET) për raportet. */
export default function PeriodFilter({
  nga,
  deri,
  onlyTo = false,
  extra,
}: {
  nga: string;
  deri: string;
  onlyTo?: boolean;
  extra?: React.ReactNode;
}) {
  return (
    <form className="row no-print" style={{ marginBottom: 14 }}>
      {!onlyTo && <label>Nga<input type="date" name="nga" defaultValue={nga} /></label>}
      <label>{onlyTo ? "Më datë" : "Deri"}<input type="date" name="deri" defaultValue={deri} /></label>
      {extra}
      <button className="btn secondary" style={{ alignSelf: "end" }}>Shfaq</button>
    </form>
  );
}
