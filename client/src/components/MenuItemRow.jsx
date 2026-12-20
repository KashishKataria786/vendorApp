import { useState } from 'react';
import { Users } from 'lucide-react';
import { formatRupees } from '../lib/money.js';
import { Stepper } from './ui/Stepper.jsx';
import { DietMark } from './DietMark.jsx';
import { StarRating } from './StarRating.jsx';
import { useT } from '../i18n/index.js';
import { makeCartLineId } from '../store/cartStore.js';

export function MenuItemRow({
  item,
  qtyMap,
  disabled,
  vendorLang,
  layout = 'grid',
  onAdd,
  onDecrement,
  onIncrement,
  onOpenReviews,
}) {
  const { t } = useT(vendorLang);
  const [imgFailed, setImgFailed] = useState(false);

  const variants = Array.isArray(item.variants) ? item.variants : [];
  const hasVariants = variants.length > 0;
  const [selectedLabel, setSelectedLabel] = useState(hasVariants ? variants[0].label : '');

  const activeVariant = hasVariants
    ? variants.find((v) => v.label === selectedLabel) || variants[0]
    : null;

  const lineId = makeCartLineId(item._id, activeVariant?.label || '');
  const qty = qtyMap?.get(lineId) || 0;
  const displayPrice = activeVariant ? activeVariant.price : item.price;

  const soldOut = !item.isAvailable;
  const hasPhoto = Boolean(item.imageUrl) && !imgFailed;

  const variantPicker = hasVariants ? (
    <div className="flex flex-wrap gap-1.5">
      {variants.map((v) => {
        const isSelected = activeVariant?.label === v.label;
        const vLineId = makeCartLineId(item._id, v.label);
        const vQty = qtyMap?.get(vLineId) || 0;
        return (
          <button
            key={v.label}
            type="button"
            onClick={() => setSelectedLabel(v.label)}
            className={`px-2 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
              isSelected
                ? 'bg-brand-soft border-brand text-brand-strong'
                : 'bg-background border-border text-text-secondary hover:border-brand/40'
            }`}
          >
            <span>{v.label}</span>
            <span className="tabular-nums opacity-80">{formatRupees(v.price)}</span>
            {vQty > 0 && (
              <span className="px-1 rounded-sm bg-brand text-text-on-brand text-[10px] tabular-nums">
                {vQty}
              </span>
            )}
          </button>
        );
      })}
    </div>
  ) : null;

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

          {item.dietType && item.dietType !== 'none' && (
            <span className="absolute top-2.5 right-2.5 bg-surface/90 backdrop-blur p-1 rounded-sm border border-border shadow-card">
              <DietMark dietType={item.dietType} />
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

        <div className="p-3.5 flex-1 flex flex-col justify-between gap-2.5">
          <div className="space-y-1.5">
            <h3 className="font-display font-bold text-base text-text-primary leading-snug line-clamp-2">
              {item.name}
            </h3>

            {onOpenReviews ? (
              <button
                type="button"
                onClick={() => onOpenReviews(item)}
                className="inline-flex items-center gap-1.5 hover:opacity-80 cursor-pointer"
                aria-label={`View or add reviews for ${item.name}`}
              >
                <StarRating value={item.ratingAvg || 0} count={item.ratingCount || 0} size="sm" />
                <span className="text-[11px] font-bold text-brand-strong hover:underline">
                  {item.ratingCount > 0 ? 'Reviews' : 'Rate'}
                </span>
              </button>
            ) : (
              <StarRating value={item.ratingAvg || 0} count={item.ratingCount || 0} size="sm" />
            )}

            {(item.serves || (item.dietType && item.dietType !== 'none')) && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-text-muted">
                {item.dietType && item.dietType !== 'none' && (
                  <DietMark dietType={item.dietType} showLabel />
                )}
                {item.serves && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3 h-3" aria-hidden="true" />
                    <span>Serves {item.serves}</span>
                  </span>
                )}
              </div>
            )}

            {variantPicker}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-divider/70">
            <span className="text-base font-extrabold text-text-primary tabular-nums">
              {formatRupees(displayPrice)}
            </span>

            {soldOut ? (
              <span className="text-xs font-bold text-text-muted">{t('menu.soldOut')}</span>
            ) : qty > 0 ? (
              <Stepper
                value={qty}
                onDecrement={() => onDecrement(lineId, qty)}
                onIncrement={() => onIncrement(lineId, qty)}
                label={activeVariant ? `${item.name} (${activeVariant.label})` : item.name}
              />
            ) : (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onAdd(activeVariant)}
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
      className={`bg-surface border border-border rounded-card shadow-card p-3.5 space-y-2.5 transition-shadow hover:shadow-elevated ${
        soldOut ? 'opacity-60 bg-surface-done' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3">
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
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <DietMark dietType={item.dietType} />
              <p className="font-semibold text-[15px] leading-snug text-text-primary truncate">
                {item.name}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-text-primary tabular-nums">
                {formatRupees(displayPrice)}
              </span>
              {item.serves && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-muted">
                  <Users className="w-3 h-3" aria-hidden="true" />
                  <span>Serves {item.serves}</span>
                </span>
              )}
              {item.category && (
                <span className="text-[11px] font-semibold text-text-muted bg-surface-secondary px-2 py-0.5 rounded-pill">
                  {item.category}
                </span>
              )}
              {onOpenReviews ? (
                <button
                  type="button"
                  onClick={() => onOpenReviews(item)}
                  className="inline-flex items-center gap-1 hover:opacity-80 cursor-pointer"
                  aria-label={`View or add reviews for ${item.name}`}
                >
                  <StarRating value={item.ratingAvg || 0} count={item.ratingCount || 0} size="sm" />
                </button>
              ) : (
                <StarRating value={item.ratingAvg || 0} count={item.ratingCount || 0} size="sm" />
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
              onDecrement={() => onDecrement(lineId, qty)}
              onIncrement={() => onIncrement(lineId, qty)}
              label={activeVariant ? `${item.name} (${activeVariant.label})` : item.name}
            />
          ) : (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onAdd(activeVariant)}
              className="min-h-[40px] px-4 rounded-md bg-brand-soft text-brand-strong border border-brand/40 font-bold text-xs hover:bg-brand hover:text-text-on-brand active:scale-[0.98] disabled:opacity-50 transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed"
            >
              + {t('menu.add')}
            </button>
          )}
        </div>
      </div>

      {variantPicker}
    </div>
  );
}
