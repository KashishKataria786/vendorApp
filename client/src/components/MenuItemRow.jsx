import { useState } from 'react';
import { formatRupees } from '../lib/money.js';
import { Stepper } from './ui/Stepper.jsx';
import { useT } from '../i18n/index.js';

export function MenuItemRow({
  item,
  qty,
  disabled,
  vendorLang,
  layout = 'grid',
  onAdd,
  onDecrement,
  onIncrement,
}) {
  const { t } = useT(vendorLang);
  const [imgFailed, setImgFailed] = useState(false);
  const soldOut = !item.isAvailable;
  const hasPhoto = Boolean(item.imageUrl) && !imgFailed;

  if (layout === 'grid') {
    return (
      <article
        className={`bg-surface border border-border rounded-card shadow-card overflow-hidden flex flex-col transition-shadow hover:shadow-elevated ${
          soldOut ? 'opacity-60' : ''
        }`}
      >
        <div className="relative h-40 bg-brand-tint overflow-hidden border-b border-divider">
          {hasPhoto ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-5xl" aria-hidden="true">
              {item.emoji}
            </div>
          )}

          {item.category && (
            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-pill bg-surface/90 backdrop-blur border border-border text-[11px] font-bold text-text-primary">
              {item.category}
            </span>
          )}

          {soldOut && (
            <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
              <span className="px-3 py-1 rounded-pill bg-surface text-text-primary text-xs font-bold shadow-card">
                {t('menu.soldOut')}
              </span>
            </div>
          )}
        </div>

        <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-text-primary leading-snug line-clamp-2">
              {item.name}
            </h3>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-base font-extrabold text-text-primary tabular-nums">
              {formatRupees(item.price)}
            </span>

            {soldOut ? (
              <span className="text-xs font-bold text-text-muted">{t('menu.soldOut')}</span>
            ) : qty > 0 ? (
              <Stepper
                value={qty}
                onDecrement={onDecrement}
                onIncrement={onIncrement}
                label={item.name}
              />
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={onAdd}
                className="min-h-[38px] px-4 rounded-md bg-brand-soft text-brand-strong border border-brand/40 font-bold text-xs hover:bg-brand hover:text-text-on-brand active:scale-[0.98] disabled:opacity-50 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed"
              >
                + {t('menu.add')}
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div
      className={`bg-surface border border-border rounded-card shadow-card p-3.5 flex items-center justify-between gap-3 transition-shadow hover:shadow-elevated ${
        soldOut ? 'opacity-60 bg-surface-done' : ''
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="w-16 h-16 rounded-md bg-brand-tint border border-border overflow-hidden flex items-center justify-center shrink-0">
          {hasPhoto ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="text-2xl" aria-hidden="true">
              {item.emoji}
            </span>
          )}
        </div>
        <div className="min-w-0">
          <p className="font-semibold text-[15px] leading-snug text-text-primary truncate">
            {item.name}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm font-extrabold text-text-primary tabular-nums">
              {formatRupees(item.price)}
            </span>
            {item.category && (
              <span className="text-[11px] font-semibold text-text-muted bg-surface-secondary px-2 py-0.5 rounded-pill">
                {item.category}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0">
        {soldOut ? (
          <span className="inline-flex items-center min-h-[36px] px-3 rounded-pill bg-surface-secondary text-text-muted text-xs font-bold border border-border">
            {t('menu.soldOut')}
          </span>
        ) : qty > 0 ? (
          <Stepper
            value={qty}
            onDecrement={onDecrement}
            onIncrement={onIncrement}
            label={item.name}
          />
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={onAdd}
            className="min-h-[40px] px-4 rounded-md bg-brand-soft text-brand-strong border border-brand/40 font-bold text-xs hover:bg-brand hover:text-text-on-brand active:scale-[0.98] disabled:opacity-50 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed"
          >
            + {t('menu.add')}
          </button>
        )}
      </div>
    </div>
  );
}
