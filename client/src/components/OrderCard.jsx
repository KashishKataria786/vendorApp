import { Banknote, Bell, Check, CheckCircle2, Clock, Flame, Smartphone, XCircle } from 'lucide-react';
import { formatRupees } from '../lib/money.js';
import { formatMinutesAgo } from '../lib/time.js';
import { useT } from '../i18n/index.js';
import { Button } from './ui/Button.jsx';
import { Badge } from './ui/Badge.jsx';

const STATUS_ICONS = {
  new: Bell,
  preparing: Flame,
  ready: CheckCircle2,
  done: Check,
  cancelled: XCircle,
};

export function OrderCard({
  order,
  vendorLang,
  isRinging = false,
  onStatusChange,
  onTogglePayment,
  onRequestCancel,
  busy = false,
}) {
  const { t } = useT(vendorLang);

  const actionMap = {
    new: { next: 'preparing', label: t('vendor.start') },
    preparing: { next: 'ready', label: t('vendor.markReady') },
    ready: { next: 'done', label: t('vendor.handedOver') },
  };
  const action = actionMap[order.status];
  const isPaid = order.paymentStatus === 'paid';
  const StatusIcon = STATUS_ICONS[order.status] || Bell;

  return (
    <article
      className={`bg-surface border rounded-card shadow-card p-4 space-y-3 ${
        order.status === 'new' && isRinging
          ? 'new-order-pulse border-brand border-2'
          : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-divider">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center justify-center px-2.5 py-1 bg-brand-soft text-brand-strong font-display text-lg font-extrabold leading-none tabular-nums rounded-md">
            #{order.tokenNumber}
          </span>
          <Badge tone={order.status} icon={StatusIcon}>
            {t(`status.${order.status}`)}
          </Badge>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-text-muted tabular-nums">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{formatMinutesAgo(order.createdAt)}</span>
        </span>
      </div>

      <ul className="space-y-1.5 text-sm font-medium text-text-primary">
        {order.items.map((item, idx) => (
          <li key={`${item.menuItemId}-${idx}`} className="flex justify-between gap-2">
            <span>
              <span className="font-bold tabular-nums text-brand-strong">{item.qty}×</span>{' '}
              {item.name}
            </span>
            <span className="tabular-nums text-text-secondary">
              {formatRupees(item.price * item.qty)}
            </span>
          </li>
        ))}
      </ul>

      {(order.customerName || order.note) && (
        <div className="text-xs text-text-secondary bg-surface-secondary rounded-md px-3 py-2 border border-border">
          {order.customerName && <p className="font-bold text-text-primary">{order.customerName}</p>}
          {order.note && <p className="mt-0.5">{order.note}</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-divider">
        <span className="text-base font-extrabold tabular-nums text-text-primary">
          {formatRupees(order.total)}
        </span>
        <div className="flex items-center gap-1.5">
          <Badge
            tone="neutral"
            icon={order.paymentMethod === 'upi' ? Smartphone : Banknote}
          >
            {order.paymentMethod === 'upi' ? 'UPI' : 'Cash'}
          </Badge>
          <button
            type="button"
            onClick={() => onTogglePayment(order._id, isPaid ? 'unpaid' : 'paid')}
            className="cursor-pointer"
            aria-label={`Toggle payment status, currently ${isPaid ? 'paid' : 'unpaid'}`}
          >
            <Badge tone={isPaid ? 'paid' : 'unpaid'} icon={isPaid ? CheckCircle2 : undefined}>
              {isPaid ? t('pay.paid') : t('pay.unpaid')}
            </Badge>
          </button>
        </div>
      </div>

      {action && (
        <div className="flex items-center gap-2 pt-1">
          <Button
            variant="primary"
            size="md"
            fullWidth
            disabled={busy}
            onClick={() => onStatusChange(order._id, action.next)}
          >
            {action.label}
          </Button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRequestCancel(order)}
            className="min-h-[44px] px-3.5 rounded-md border border-border text-xs font-bold text-danger hover:bg-danger-soft transition-colors cursor-pointer shrink-0"
          >
            {t('vendor.cancel')}
          </button>
        </div>
      )}
    </article>
  );
}
