import { AnimatePresence, motion } from 'framer-motion';
import { formatRupees } from '../lib/money.js';
import { useT } from '../i18n/index.js';

export function CartBar({ itemCount, total, vendorLang, onOpen }) {
  const { t } = useT(vendorLang);

  return (
    <AnimatePresence>
      {itemCount > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 360 }}
          className="fixed bottom-4 inset-x-4 z-30 max-w-3xl mx-auto"
        >
          <button
            type="button"
            onClick={onOpen}
            className="w-full min-h-[56px] px-5 rounded-btn bg-shutter text-white border-2 border-ink shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-pressed flex items-center justify-between cursor-pointer"
          >
            <span className="text-base font-semibold">
              {itemCount === 1 ? t('cart.item') : t('cart.items', { count: itemCount })}
            </span>
            <span className="flex items-center gap-3">
              <span className="text-lg font-bold tabular-nums">{formatRupees(total)}</span>
              <span className="px-3 py-1 rounded-pill bg-signboard text-ink text-sm font-bold">
                {t('cart.view')}
              </span>
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
