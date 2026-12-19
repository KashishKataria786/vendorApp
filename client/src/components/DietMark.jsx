const CONFIG = {
  veg: {
    label: 'Veg',
    border: 'border-[#15803D]',
    dot: 'bg-[#15803D]',
    text: 'text-[#15803D]',
  },
  'non-veg': {
    label: 'Non-Veg',
    border: 'border-[#B91C1C]',
    dot: 'bg-[#B91C1C]',
    text: 'text-[#B91C1C]',
  },
  egg: {
    label: 'Egg',
    border: 'border-[#D97706]',
    dot: 'bg-[#D97706]',
    text: 'text-[#B45309]',
  },
};

export function DietMark({ dietType = 'veg', showLabel = false, className = '' }) {
  const cfg = CONFIG[dietType];
  if (!cfg) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 shrink-0 ${className}`}
      title={cfg.label}
      aria-label={cfg.label}
    >
      <span
        className={`w-4 h-4 rounded-[3px] border-[1.5px] bg-white inline-flex items-center justify-center ${cfg.border}`}
        aria-hidden="true"
      >
        <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
      </span>
      {showLabel && (
        <span className={`text-[11px] font-bold leading-none ${cfg.text}`}>{cfg.label}</span>
      )}
    </span>
  );
}
