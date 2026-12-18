export function StatTile({ label, value }) {
  return (
    <div className="bg-paper border border-line rounded-card p-4">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="font-display text-3xl leading-tight tabular-nums text-ink mt-1">{value}</p>
    </div>
  );
}
