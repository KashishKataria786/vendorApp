const tones = {
  new: 'bg-signboard text-ink border-ink',
  preparing: 'bg-shutter-soft text-shutter-strong border-shutter-strong/30',
  ready: 'bg-pudina-soft text-pudina border-pudina/30',
  done: 'bg-line text-muted border-line',
  cancelled: 'bg-mirchi-soft text-mirchi border-mirchi/30',
  neutral: 'bg-chalk text-ink border-line',
  paid: 'bg-pudina-soft text-pudina border-pudina/30',
  unpaid: 'bg-chalk text-muted border-line',
};

export function Badge({ tone = 'neutral', icon: Icon, className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-pill text-xs font-semibold border ${tones[tone] || tones.neutral} ${className}`}
    >
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}
