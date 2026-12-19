export function Chip({ active = false, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-pill text-xs font-bold border transition-colors duration-150 whitespace-nowrap cursor-pointer ${
        active
          ? 'bg-brand text-text-on-brand border-brand'
          : 'bg-surface text-text-secondary border-border hover:border-brand/50 hover:text-text-primary'
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
