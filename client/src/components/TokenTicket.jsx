import { motion } from 'framer-motion';
import { useT } from '../i18n/index.js';

export function TokenTicket({ stallName, tokenNumber, status, vendorLang }) {
  const { t } = useT(vendorLang);
  const isReady = status === 'ready';
  const isCancelled = status === 'cancelled';

  return (
    <motion.div
      animate={isReady ? { scale: [1, 1.03, 1] } : { scale: 1 }}
      transition={{ duration: 0.45 }}
      className={`relative bg-signboard text-ink rounded-ticket shadow-hard mx-auto max-w-sm overflow-hidden ${
        isReady ? 'border-[3px] border-ink' : 'border-2 border-ink'
      }`}
    >
      {/* Left and right ticket notches */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-pill bg-chalk border-2 border-ink"
      />
      <span
        aria-hidden="true"
        className="absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-pill bg-chalk border-2 border-ink"
      />

      <div className="px-6 pt-4 pb-3 text-center">
        <p className="text-sm font-bold text-ink/80 truncate">{stallName}</p>
        <p className="text-xs font-semibold text-ink/70 mt-0.5">{t('order.token')}</p>
      </div>

      <div className="border-t-2 border-dashed border-ink/50 mx-4" />

      <div className="px-6 py-5 text-center">
        <p
          className={`font-display text-[96px] leading-[96px] tabular-nums ${
            isCancelled ? 'line-through text-mirchi' : 'text-ink'
          }`}
        >
          {tokenNumber}
        </p>
        <p className="mt-2 text-lg font-bold">
          {t(`status.${status}`)}
        </p>
      </div>
    </motion.div>
  );
}
