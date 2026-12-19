import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { formatRupees } from '../lib/money.js';
import { useT } from '../i18n/index.js';

export function CartBar({ itemCount, total, vendorLang, onOpen }) {
  const { t } = useT(vendorLang);

  return (
    <AnimatePresence>
      {itemCount > 0 && (
        <motion.div
          initial={{ y: 72, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 72, opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className="lg:hidden fixed bottom-3 inset-x-3 z-30 max-w-2xl mx-auto"
        >
          <button
            type="button"
            onClick={onOpen}
            className="w-full min-h-[54px] px-4 rounded-card bg-brand text-text-on-brand shadow-elevated active:scale-[0.99] transition-transform flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-sm font-bold">
              <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{itemCount === 1 ? t('cart.item') : t('cart.items', { count: itemCount })}</span>
              <span className="opacity-50">|</span>
              <span className="tabular-nums">{formatRupees(total)}</span>
            </span>
            <span className="px-3.5 py-1.5 rounded-pill bg-black/15 text-text-on-brand text-xs font-bold">
              {t('cart.view')}
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
