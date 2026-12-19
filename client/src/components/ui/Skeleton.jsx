export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-card bg-border/60 ${className}`} aria-hidden="true" />;
}
