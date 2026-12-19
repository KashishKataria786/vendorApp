export function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 min-h-[40px] px-1 cursor-pointer disabled:opacity-50"
    >
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-pill border transition-colors duration-150 ${
          checked ? 'bg-success border-success' : 'bg-surface-done border-border'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-pill bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </span>
      {label && <span className="text-xs font-semibold text-text-secondary">{label}</span>}
    </button>
  );
}
