import { motion } from 'framer-motion';
import { Bell, Check, CheckCircle2, Flame, XCircle } from 'lucide-react';
import { useT } from '../i18n/index.js';
import { Badge } from './ui/Badge.jsx';

const STATUS_ICONS = {
  new: Bell,
  preparing: Flame,
  ready: CheckCircle2,
  done: Check,
  cancelled: XCircle,
};

export function TokenTicket({ stallName, tokenNumber, status, vendorLang }) {
  const { t } = useT(vendorLang);
  const isReady = status === 'ready';
  const isCancelled = status === 'cancelled';
  const StatusIcon = STATUS_ICONS[status] || Bell;

  return (
    <motion.div
      animate={isReady ? { scale: [1, 1.02, 1] } : { scale: 1 }}
      transition={{ duration: 0.28 }}
      className={`bg-surface rounded-lg overflow-hidden border shadow-elevated ${
        isReady ? 'border-success ring-2 ring-success/20' : 'border-border'
      }`}
    >
      <div className="bg-sidebar-bg text-sidebar-text px-5 py-3 flex items-center justify-between">
        <span className="text-xs font-bold truncate">{stallName}</span>
        <span className="text-xs font-semibold text-sidebar-muted">{t('order.token')}</span>
      </div>

      <div className="px-6 py-6 text-center bg-surface">
        <p
          className={`font-display text-[64px] leading-[72px] font-extrabold tabular-nums ${
            isCancelled ? 'line-through text-danger' : 'text-brand-strong'
          }`}
        >
          #{tokenNumber}
        </p>

        <div className="mt-4 pt-4 border-t border-dashed border-border flex flex-col items-center gap-2">
          <Badge tone={status} icon={StatusIcon}>
            {t(`status.${status}`)}
          </Badge>

          {!isCancelled && (
            <p className="text-xs font-medium text-text-muted">{t('order.keepHandy')}</p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
