export function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2 min-h-[48px] px-1 cursor-pointer disabled:opacity-50"
    >
      <span
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill border-2 border-ink transition-colors ${
          checked ? 'bg-pudina' : 'bg-line'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-pill bg-paper border border-ink transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </span>
      {label && <span className="text-sm font-semibold">{label}</span>}
    </button>
  );
}
