import { Banknote, CheckCircle2, Clock, Smartphone } from 'lucide-react';
import { formatRupees } from '../lib/money.js';
import { formatMinutesAgo } from '../lib/time.js';
import { useT } from '../i18n/index.js';
import { Button } from './ui/Button.jsx';
import { Badge } from './ui/Badge.jsx';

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
    new: { next: 'preparing', label: t('vendor.start'), variant: 'signboard' },
    preparing: { next: 'ready', label: t('vendor.markReady'), variant: 'primary' },
    ready: { next: 'done', label: t('vendor.handedOver'), variant: 'primary' },
  };
  const action = actionMap[order.status];
  const isPaid = order.paymentStatus === 'paid';

  return (
    <article
      className={`bg-paper border-2 border-ink rounded-card p-4 space-y-3 ${
        order.status === 'new' && isRinging ? 'new-order-pulse' : ''
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-display text-3xl leading-none tabular-nums text-ink">
          #{order.tokenNumber}
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-muted tabular-nums">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{formatMinutesAgo(order.createdAt)}</span>
        </span>
      </div>

      <ul className="space-y-1 text-base font-semibold">
        {order.items.map((item, idx) => (
          <li key={`${item.menuItemId}-${idx}`} className="flex justify-between gap-2">
            <span>
              {item.qty} x {item.name}
            </span>
          </li>
        ))}
      </ul>

      {(order.customerName || order.note) && (
        <div className="text-sm text-muted bg-chalk rounded-btn px-3 py-2 border border-line">
          {order.customerName && <p className="font-bold text-ink">{order.customerName}</p>}
          {order.note && <p>{order.note}</p>}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-lg font-bold tabular-nums">{formatRupees(order.total)}</span>
        <div className="flex items-center gap-2">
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
        <div className="space-y-2 pt-1">
          <Button
            variant={action.variant}
            size="lg"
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
            className="w-full py-2 text-sm font-semibold text-mirchi hover:underline cursor-pointer"
          >
            {t('vendor.cancel')}
          </button>
        </div>
      )}
    </article>
  );
}
