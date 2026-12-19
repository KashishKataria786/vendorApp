export function StatTile({ label, value, sub, accent = false }) {
  return (
    <div
      className={`bg-surface border rounded-card shadow-card p-4 ${
        accent ? 'border-brand/50 bg-brand-tint' : 'border-border'
      }`}
    >
      <p className="text-xs font-semibold text-text-secondary">{label}</p>
      <p className="font-display text-2xl sm:text-3xl font-extrabold leading-tight tabular-nums text-text-primary mt-1">
        {value}
      </p>
      {sub && <p className="text-xs font-medium text-text-muted mt-1">{sub}</p>}
    </div>
  );
}
