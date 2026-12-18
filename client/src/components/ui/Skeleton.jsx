export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-card bg-line/70 ${className}`} aria-hidden="true" />;
}
