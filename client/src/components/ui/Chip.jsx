export function Chip({ active = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-pill text-sm font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
        active
          ? 'bg-shutter text-white border-ink'
          : 'bg-paper text-ink border-line hover:border-ink'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
