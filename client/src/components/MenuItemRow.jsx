import { formatRupees } from '../lib/money.js';
import { Stepper } from './ui/Stepper.jsx';
import { useT } from '../i18n/index.js';

export function MenuItemRow({ item, qty, disabled, vendorLang, onAdd, onDecrement, onIncrement }) {
  const { t } = useT(vendorLang);
  const soldOut = !item.isAvailable;

  return (
    <div
      className={`bg-paper border border-line rounded-card p-3 flex items-center justify-between gap-3 ${
        soldOut ? 'opacity-65' : ''
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className="w-12 h-12 rounded-pill bg-shutter-soft flex items-center justify-center text-2xl shrink-0"
          aria-hidden="true"
        >
          {item.emoji}
        </span>
        <div className="min-w-0">
          <p className="font-bold text-base leading-snug text-ink truncate">{item.name}</p>
          <p className="text-sm font-semibold text-muted tabular-nums">
            {formatRupees(item.price)}
          </p>
        </div>
      </div>

      <div className="shrink-0">
        {soldOut ? (
          <span className="inline-block px-3 py-1.5 rounded-pill bg-chalk text-muted text-sm font-semibold border border-line">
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
            className="min-h-[48px] px-5 rounded-btn bg-paper text-shutter-strong border-2 border-ink font-bold text-sm hover:bg-shutter-soft active:bg-shutter-soft disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {t('menu.add')}
          </button>
        )}
      </div>
    </div>
  );
}
