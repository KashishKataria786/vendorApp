import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Clock, Flame, PackageCheck, Radio, Smartphone, XCircle } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { createPublicSocket } from '../../lib/socket.js';
import { buildUpiLink } from '../../lib/upi.js';
import { useT } from '../../i18n/index.js';
import { TokenTicket } from '../../components/TokenTicket.jsx';
import { LangToggle } from '../../components/LangToggle.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';

const STEPS = [
  { key: 'new', icon: Clock },
  { key: 'preparing', icon: Flame },
  { key: 'ready', icon: CheckCircle2 },
  { key: 'done', icon: PackageCheck },
];

const STEP_INDEX = { new: 0, preparing: 1, ready: 2, done: 3 };

export default function TrackOrderPage() {
  const { publicId } = useParams();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const vibratedRef = useRef(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['public-order', publicId],
    queryFn: () => apiFetch(`/api/public/orders/${publicId}`),
    refetchInterval: connected ? false : 8000,
  });

  const order = data?.order;
  const { t } = useT(order?.language);

  useEffect(() => {
    if (!publicId) return;
    const socket = createPublicSocket();

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('order:watch', { publicId }, () => {});
      refetch();
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('order:status', (payload) => {
      if (payload?.publicId !== publicId) return;
      queryClient.setQueryData(['public-order', publicId], (old) => {
        if (!old?.order) return old;
        return {
          ...old,
          order: {
            ...old.order,
            status: payload.status,
            paymentStatus: payload.paymentStatus,
          },
        };
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [publicId, queryClient, refetch]);

  useEffect(() => {
    if (order?.status === 'ready' && !vibratedRef.current) {
      vibratedRef.current = true;
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(200);
      }
    }
  }, [order?.status]);

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-chalk p-4 max-w-md mx-auto space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-dvh bg-chalk flex items-center justify-center p-4">
        <div className="bg-paper border-2 border-ink rounded-card p-6 max-w-md w-full text-center">
          <p className="text-lg font-bold">{error?.message || 'Order not found.'}</p>
        </div>
      </div>
    );
  }

  const currentStep = STEP_INDEX[order.status] ?? -1;
  const showUpiBtn =
    order.paymentMethod === 'upi' &&
    order.paymentStatus === 'unpaid' &&
    Boolean(order.upiId) &&
    !['done', 'cancelled'].includes(order.status);

  return (
    <div className="min-h-dvh bg-chalk pb-10">
      <header className="shutter-bg shutter-surface border-b-2 border-ink px-4 py-3 text-white">
        <div className="max-w-md mx-auto flex items-center justify-between gap-2">
          <Link to={order.slug ? `/v/${order.slug}` : '#'} className="font-display text-2xl text-signboard truncate">
            {order.stallName}
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1 text-xs font-bold">
              <Radio className={`w-3.5 h-3.5 ${connected ? 'text-signboard' : 'text-white/60'}`} />
              <span>{connected ? t('order.live') : t('order.reconnecting')}</span>
            </span>
            <LangToggle vendorLang={order.language} onBlue />
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-5">
        <div aria-live="polite" className="sr-only">
          {t(`status.${order.status}`)}
        </div>

        <TokenTicket
          stallName={order.stallName}
          tokenNumber={order.tokenNumber}
          status={order.status}
          vendorLang={order.language}
        />

        {order.status === 'cancelled' ? (
          <div className="bg-mirchi-soft text-mirchi border border-mirchi/30 rounded-card p-4 flex items-center gap-3 font-bold">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>{t('status.cancelled')}</span>
          </div>
        ) : (
          <div className="bg-paper border border-line rounded-card p-4">
            <div className="grid grid-cols-4 gap-1 text-center">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const reached = idx <= currentStep;
                const active = idx === currentStep;
                return (
                  <div key={step.key} className="flex flex-col items-center gap-1.5">
                    <motion.div
                      animate={active ? { scale: [1, 1.15, 1] } : { scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className={`w-9 h-9 rounded-pill border-2 flex items-center justify-center ${
                        reached
                          ? 'bg-pudina text-white border-ink'
                          : 'bg-chalk text-muted border-line'
                      }`}
                    >
                      {reached && idx < currentStep ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </motion.div>
                    <span
                      className={`text-xs leading-tight font-semibold ${
                        reached ? 'text-ink' : 'text-muted'
                      }`}
                    >
                      {t(`status.${step.key}`)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <section className="bg-paper border border-line rounded-card p-4 space-y-3">
          <div className="space-y-2">
            {order.items.map((item, idx) => (
              <div key={`${item.menuItemId}-${idx}`} className="flex justify-between gap-2 text-base font-semibold">
                <span>
                  {item.qty} x {item.name}
                </span>
                <span className="tabular-nums">{formatRupees(item.price * item.qty)}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-line pt-3 flex items-center justify-between text-lg font-bold">
            <span>{t('cart.total')}</span>
            <span className="tabular-nums">{formatRupees(order.total)}</span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <Badge tone="neutral">
              {order.paymentMethod === 'upi' ? t('pay.upi') : t('pay.cash')}
            </Badge>
            <Badge tone={order.paymentStatus === 'paid' ? 'paid' : 'unpaid'}>
              {order.paymentStatus === 'paid' ? t('pay.paid') : t('pay.unpaid')}
            </Badge>
          </div>
        </section>

        {showUpiBtn && (
          <div className="space-y-2">
            <a
              href={buildUpiLink({
                upiId: order.upiId,
                stallName: order.stallName,
                amount: order.total,
                tokenNumber: order.tokenNumber,
              })}
              className="w-full min-h-[56px] px-5 rounded-btn bg-shutter text-white border-2 border-ink shadow-hard active:translate-x-[2px] active:translate-y-[2px] active:shadow-hard-pressed flex items-center justify-center gap-2 text-lg font-bold"
            >
              <Smartphone className="w-5 h-5" />
              <span>{t('pay.upiBtn', { amount: order.total })}</span>
            </a>
            <p className="text-sm text-muted text-center">{t('pay.upiNote')}</p>
          </div>
        )}
      </main>
    </div>
  );
}
