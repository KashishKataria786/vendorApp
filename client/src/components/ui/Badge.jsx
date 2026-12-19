const tones = {
  new: 'bg-warning-soft text-warning border-warning/30',
  preparing: 'bg-info-soft text-info border-info/30',
  ready: 'bg-success-soft text-success border-success/30',
  done: 'bg-surface-done text-text-secondary border-border',
  cancelled: 'bg-danger-soft text-danger border-danger/30',
  neutral: 'bg-surface-secondary text-text-primary border-border',
  paid: 'bg-success-soft text-success border-success/30',
  unpaid: 'bg-warning-soft text-warning border-warning/30',
};

export function Badge({ tone = 'neutral', icon: Icon, className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill text-[11px] font-bold border ${tones[tone] || tones.neutral} ${className}`}
    >
      {Icon && <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
