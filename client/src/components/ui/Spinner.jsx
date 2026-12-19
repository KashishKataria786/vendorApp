const sizeMap = {
  xs: 'w-3.5 h-3.5 border-[2px]',
  sm: 'w-4 h-4 border-[2px]',
  md: 'w-6 h-6 border-[2.5px]',
  lg: 'w-9 h-9 border-[3px]',
};

export function Spinner({ size = 'md', label = '', className = '', inverse = false }) {
  const ringColors = inverse
    ? 'border-current/30 border-t-current'
    : 'border-brand/25 border-t-brand';

  const circle = (
    <span
      role="status"
      aria-label={label || 'Loading'}
      className={`inline-block rounded-full animate-spin shrink-0 ${sizeMap[size] || sizeMap.md} ${ringColors} ${className}`}
    />
  );

  if (!label) return circle;

  return (
    <span className="inline-flex items-center justify-center gap-2.5 text-sm font-semibold text-text-secondary">
      {circle}
      <span>{label}</span>
    </span>
  );
}

export function PageLoader({ label = 'Loading...' }) {
  return (
    <div className="min-h-[45vh] w-full flex flex-col items-center justify-center gap-3 p-8">
      <div className="w-14 h-14 rounded-card bg-surface border border-border shadow-card flex items-center justify-center">
        <Spinner size="lg" />
      </div>
      <p className="text-xs font-bold uppercase tracking-wider text-text-muted">{label}</p>
    </div>
  );
}
