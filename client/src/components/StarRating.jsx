import { Star } from 'lucide-react';

export function StarRating({
  value = 0,
  count = null,
  size = 'sm',
  interactive = false,
  onChange,
  className = '',
}) {
  const iconSize = size === 'lg' ? 'w-7 h-7' : size === 'md' ? 'w-5 h-5' : 'w-3.5 h-3.5';

  if (interactive) {
    return (
      <div
        className={`inline-flex items-center gap-1 ${className}`}
        role="radiogroup"
        aria-label="Star rating"
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= value;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={value === star}
              aria-label={`${star} star${star === 1 ? '' : 's'}`}
              onClick={() => onChange?.(star)}
              className="p-0.5 rounded-sm transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            >
              <Star
                className={`${iconSize} ${
                  filled
                    ? 'fill-[#F59E0B] text-[#D97706]'
                    : 'fill-transparent text-border-strong/35'
                }`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    );
  }

  const rounded = Math.round(value);
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconSize} ${
              star <= rounded
                ? 'fill-[#F59E0B] text-[#D97706]'
                : 'fill-transparent text-text-muted/35'
            }`}
          />
        ))}
      </span>
      <span className="text-xs font-bold tabular-nums text-text-primary">
        {value > 0 ? Number(value).toFixed(1) : 'New'}
      </span>
      {count !== null && count > 0 && (
        <span className="text-[11px] font-medium tabular-nums text-text-muted">({count})</span>
      )}
    </span>
  );
}
