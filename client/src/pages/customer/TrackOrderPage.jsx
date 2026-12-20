import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Radio,
  Smartphone,
  Star,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { applyCustomTheme } from '../../lib/themes.js';
import { createPublicSocket } from '../../lib/socket.js';
import {
  startLoopingAlert,
  stopLoopingAlert,
  unlockAudio,
} from '../../lib/sound.js';
import { requestNotificationPermission, showSystemNotification } from '../../lib/notifications.js';
import { buildUpiAppLink, buildUpiLink, UPI_APPS } from '../../lib/upi.js';
import { loadRecentOrders } from '../../store/cartStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { useT } from '../../i18n/index.js';
import { TokenTicket } from '../../components/TokenTicket.jsx';
import { ShutterHeader } from '../../components/ShutterHeader.jsx';
import { CustomerSidepanel } from '../../components/CustomerSidepanel.jsx';
import { SoundPicker } from '../../components/SoundPicker.jsx';
import { UpiAppLogo } from '../../components/UpiAppLogo.jsx';
import { DishReviewsSheet } from '../../components/DishReviewsSheet.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { PageLoader } from '../../components/ui/Spinner.jsx';

const STEPS = [
  { key: 'new', icon: Bell },
  { key: 'preparing', icon: Flame },
  { key: 'ready', icon: CheckCircle2 },
  { key: 'done', icon: Check },
];

const STEP_INDEX = { new: 0, preparing: 1, ready: 2, done: 3 };

export default function TrackOrderPage() {
  const { publicId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const [reviewItem, setReviewItem] = useState(null);
  const soundEnabled = usePrefsStore((s) => s.customerSoundEnabled);
  const setSoundEnabled = usePrefsStore((s) => s.setCustomerSoundEnabled);
  const soundEffect = usePrefsStore((s) => s.customerSoundEffect);
  const setSoundEffect = usePrefsStore((s) => s.setCustomerSoundEffect);
  const notifiedReadyRef = useRef(false);
  const pendingReadySoundRef = useRef(false);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const soundEffectRef = useRef(soundEffect);
  soundEffectRef.current = soundEffect;
  const orderInfoRef = useRef({ tokenNumber: '', stallName: '' });

  function stopCustomerAlert() {
    pendingReadySoundRef.current = false;
    stopLoopingAlert();
    setIsRinging(false);
  }

  // Always allow sound ON by default; auto-unlock on first user gesture
  useEffect(() => {
    let active = true;
    const tryUnlock = async () => {
      if (!soundEnabledRef.current) return;
      const ok = await unlockAudio();
      if (active && ok) {
        setAudioUnlocked(true);
        if (pendingReadySoundRef.current) {
          const played = await startLoopingAlert(soundEffectRef.current, {
            title: `Token #${orderInfoRef.current.tokenNumber} Ready`,
            artist: orderInfoRef.current.stallName || 'Nukkad',
            onStop: () => setIsRinging(false),
          });
          if (played) {
            pendingReadySoundRef.current = false;
            setIsRinging(true);
          }
        }
      }
    };
    tryUnlock();
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('keydown', tryUnlock, { passive: true });
    return () => {
      active = false;
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    };
  }, []);

  useEffect(() => () => stopCustomerAlert(), []);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['public-order', publicId],
    queryFn: () => apiFetch(`/api/public/orders/${publicId}`),
    refetchInterval: connected ? false : 8000,
  });

  const order = data?.order;
  const { t } = useT(order?.language);

  useEffect(() => {
    if (order) {
      applyCustomTheme(order);
    }
  }, [order]);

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
    if (order) {
      orderInfoRef.current = {
        tokenNumber: order.tokenNumber,
        stallName: order.stallName,
      };
    }
    if (order?.status === 'ready' && !notifiedReadyRef.current) {
      notifiedReadyRef.current = true;
      setIsRinging(true);
      showSystemNotification(`Token #${order.tokenNumber} is Ready!`, {
        body: `Collect your order from ${order.stallName}.`,
        tag: `order-ready-${order.publicId}`,
        url: `/order/${order.publicId}`,
      });
      if (soundEnabledRef.current) {
        startLoopingAlert(soundEffectRef.current, {
          title: `Token #${order.tokenNumber} Ready to Collect`,
          artist: order.stallName || 'Nukkad',
          onStop: () => setIsRinging(false),
        }).then((played) => {
          if (!played) {
            pendingReadySoundRef.current = true;
          }
        });
      }
    } else if (order?.status === 'done' || order?.status === 'cancelled') {
      stopCustomerAlert();
    }
  }, [order?.status, order?.tokenNumber, order?.stallName]);

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <PageLoader label="Loading order status..." />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <div className="bg-surface border border-border-strong rounded-card p-6 max-w-md w-full text-center space-y-3">
          <p className="text-lg font-bold text-text-primary">{error?.message || 'Order not found.'}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => refetch()}>Retry</Button>
            <Link to="/">
              <Button variant="secondary">Back to Stall Directory</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentStep = STEP_INDEX[order.status] ?? -1;
  const recentOrders = order.slug ? loadRecentOrders(order.slug) : [];
  const showUpiBtn =
    order.paymentMethod === 'upi' &&
    order.paymentStatus === 'unpaid' &&
    Boolean(order.upiId) &&
    !['done', 'cancelled'].includes(order.status);

  const vendorStub = {
    stallName: order.stallName,
    slug: order.slug,
    isOpen: true,
    language: order.language,
    logoType: order.logoType,
    logoIcon: order.logoIcon,
    logoText: order.logoText,
    logoUrl: order.logoUrl,
  };

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <ShutterHeader
        stallName={order.stallName}
        isOpen={true}
        vendorLang={order.language}
        logoType={order.logoType}
        logoIcon={order.logoIcon}
        logoText={order.logoText}
        logoUrl={order.logoUrl}
        onOpenNav={() => setMobilePanelOpen(true)}
        rightSlot={
          <div className="flex items-center gap-2">
            <SoundPicker
              enabled={soundEnabled}
              onToggleEnabled={async (next) => {
                if (!next) {
                  setSoundEnabled(false);
                  stopCustomerAlert();
                } else {
                  setSoundEnabled(true);
                  requestNotificationPermission();
                  const ok = await unlockAudio();
                  if (ok) setAudioUnlocked(true);
                  if (order.status === 'ready') {
                    setIsRinging(true);
                    startLoopingAlert(soundEffectRef.current, {
                      title: `Token #${order.tokenNumber} Ready to Collect`,
                      artist: order.stallName || 'Nukkad',
                      onStop: () => setIsRinging(false),
                    });
                  }
                }
              }}
              soundEffect={soundEffect}
              onSelectSound={(nextId) => {
                setSoundEffect(nextId);
                if (isRinging && soundEnabledRef.current) {
                  startLoopingAlert(nextId, {
                    title: `Token #${order.tokenNumber} Ready to Collect`,
                    artist: order.stallName || 'Nukkad',
                    onStop: () => setIsRinging(false),
                  });
                }
              }}
              label="Ready Alert Sound"
              compact
            />
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-pill border text-[11px] font-bold uppercase tracking-wider ${
                connected
                  ? 'bg-success-soft text-success border-success/40'
                  : 'bg-warning-soft text-warning border-warning/40'
              }`}
            >
              <Radio className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">{connected ? t('order.live') : t('order.reconnecting')}</span>
            </span>
          </div>
        }
      />

      <div className="flex-1 max-w-content w-full mx-auto flex">
        <CustomerSidepanel
          vendor={vendorStub}
          activeView="orders"
          onSelectView={(view) => {
            if (view === 'menu' && order.slug) {
              navigate(`/v/${order.slug}`);
            }
          }}
          recentOrdersCount={recentOrders.length}
          mobileOpen={mobilePanelOpen}
          onCloseMobile={() => setMobilePanelOpen(false)}
        />

        <main className="flex-1 p-4 sm:p-6">
          <div className="max-w-4xl mx-auto space-y-5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-divider">
              <Link
                to={order.slug ? `/v/${order.slug}` : '/'}
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-secondary hover:text-text-primary"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Menu</span>
              </Link>
              <span className="text-xs font-mono text-text-muted">ID: {order.publicId}</span>
            </div>

            {isRinging && (
              <button
                type="button"
                onClick={stopCustomerAlert}
                className="w-full min-h-[52px] px-4 py-3 rounded-md bg-brand text-text-on-brand border border-brand-strong shadow-elevated font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer new-order-pulse"
              >
                <VolumeX className="w-5 h-5" />
                <span>Stop Ready Alert</span>
              </button>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Left: Token + Stepper */}
              <div className="md:col-span-6 space-y-4">
                <div aria-live="polite">
                  <TokenTicket
                    stallName={order.stallName}
                    tokenNumber={order.tokenNumber}
                    status={order.status}
                    vendorLang={order.language}
                  />
                </div>

                {['new', 'preparing'].includes(order.status) && order.estimatedMinutes !== null && (
                  <div className="bg-brand-soft border border-brand/35 rounded-card px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-brand-strong">
                      <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="text-xs font-bold">
                        {order.ordersAhead > 0
                          ? `${order.ordersAhead} order${order.ordersAhead === 1 ? '' : 's'} ahead of you`
                          : 'You are next in line!'}
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-pill bg-surface border border-brand/30 text-xs font-extrabold tabular-nums text-brand-strong shrink-0">
                      ~{order.estimatedMinutes} min
                    </span>
                  </div>
                )}

                {order.status === 'cancelled' ? (
                  <div className="bg-danger-soft border border-danger rounded-card p-4 flex items-center gap-3 text-danger">
                    <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <p className="font-bold text-sm">{t('status.cancelled')}</p>
                  </div>
                ) : (
                  <div className="bg-surface border border-border rounded-card p-4">
                    <div className="grid grid-cols-4 gap-2">
                      {STEPS.map((step, index) => {
                        const reached = index <= currentStep;
                        const active = index === currentStep;
                        const Icon = step.icon;
                        return (
                          <div key={step.key} className="flex flex-col items-center text-center gap-1.5">
                            <motion.div
                              animate={active ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                              transition={{ duration: 0.2 }}
                              className={`w-9 h-9 rounded-md flex items-center justify-center border ${
                                reached
                                  ? 'bg-brand-strong border-border-strong text-text-on-brand'
                                  : 'bg-surface-secondary border-border text-text-muted'
                              }`}
                            >
                              <Icon className="w-4 h-4" aria-hidden="true" />
                            </motion.div>
                            <span
                              className={`text-[11px] leading-tight font-semibold ${
                                reached ? 'text-text-primary' : 'text-text-muted'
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
              </div>

              {/* Right: Items + Payment */}
              <div className="md:col-span-6 space-y-4">
                <section className="bg-surface border border-border rounded-card p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-divider pb-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                      Order Summary
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge tone="neutral">
                        {order.paymentMethod === 'upi' ? 'UPI' : 'Cash'}
                      </Badge>
                      <Badge tone={order.paymentStatus === 'paid' ? 'paid' : 'unpaid'}>
                        {order.paymentStatus === 'paid' ? t('pay.paid') : t('pay.unpaid')}
                      </Badge>
                    </div>
                  </div>

                  <ul className="divide-y divide-divider text-sm">
                    {order.items.map((item, idx) => (
                      <li key={`${item.menuItemId}-${idx}`} className="py-2 flex justify-between gap-2">
                        <span className="font-medium text-text-primary">
                          <span className="font-bold tabular-nums text-brand-strong">{item.qty}×</span>{' '}
                          {item.name}
                        </span>
                        <span className="font-semibold tabular-nums text-text-secondary">
                          {formatRupees(item.price * item.qty)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2.5 border-t border-border flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                      {t('cart.total')}
                    </span>
                    <span className="font-display text-xl font-extrabold tabular-nums text-text-primary">
                      {formatRupees(order.total)}
                    </span>
                  </div>
                </section>

                {showUpiBtn && (
                  <div className="bg-surface border border-border rounded-card shadow-card p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                        {t('pay.upi')}
                      </span>
                      <span className="text-sm font-extrabold tabular-nums text-text-primary">
                        {formatRupees(order.total)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {UPI_APPS.map((app) => (
                        <a
                          key={app.id}
                          href={buildUpiAppLink(app, {
                            upiId: order.upiId,
                            stallName: order.stallName,
                            amount: order.total,
                            tokenNumber: order.tokenNumber,
                          })}
                          className="min-h-[50px] px-3 rounded-md border border-border bg-background hover:border-brand/60 hover:bg-surface-secondary flex items-center justify-center gap-2.5 text-xs font-bold text-text-primary transition-colors"
                        >
                          <UpiAppLogo appId={app.id} className="w-7 h-7 shrink-0" />
                          <span>{app.name}</span>
                        </a>
                      ))}
                    </div>

                    <a
                      href={buildUpiLink({
                        upiId: order.upiId,
                        stallName: order.stallName,
                        amount: order.total,
                        tokenNumber: order.tokenNumber,
                      })}
                      className="w-full min-h-[48px] px-4 rounded-md border border-transparent bg-brand text-text-on-brand font-bold text-sm inline-flex items-center justify-center gap-2 hover:opacity-95"
                    >
                      <Smartphone className="w-4 h-4" aria-hidden="true" />
                      <span>{t('pay.upiBtn', { amount: order.total })}</span>
                    </a>
                    <p className="text-xs font-medium text-text-secondary text-center">
                      {t('pay.upiNote')}
                    </p>
                  </div>
                )}
                {order.status === 'ready' && soundEnabled && !audioUnlocked && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await unlockAudio();
                      if (ok) {
                        setAudioUnlocked(true);
                        setIsRinging(true);
                        startLoopingAlert(soundEffectRef.current, {
                          title: `Token #${order.tokenNumber} Ready to Collect`,
                          artist: order.stallName || 'Nukkad',
                          onStop: () => setIsRinging(false),
                        });
                      }
                    }}
                    className="w-full min-h-[44px] px-4 rounded-md bg-success-soft text-success border border-success/40 font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Bell className="w-4 h-4" />
                    <span>Tap to play ready chime</span>
                  </button>
                )}
                {['ready', 'done'].includes(order.status) && order.items?.length > 0 && (
                  <section className="bg-surface border border-border rounded-card p-4 space-y-3">
                    <div className="flex items-center gap-2 border-b border-divider pb-2">
                      <Star className="w-4 h-4 fill-[#F59E0B] text-[#D97706]" aria-hidden="true" />
                      <h2 className="font-display text-xs font-bold uppercase tracking-wider text-text-primary">
                        Rate your dishes
                      </h2>
                    </div>
                    <ul className="space-y-2">
                      {Array.from(
                        new Map(order.items.map((it) => [it.menuItemId, it])).values()
                      ).map((it) => (
                        <li
                          key={it.menuItemId}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-md border border-border bg-background"
                        >
                          <span className="text-xs font-bold text-text-primary truncate">
                            {it.emoji} {it.name}
                          </span>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              setReviewItem({
                                _id: it.menuItemId,
                                name: it.name,
                                emoji: it.emoji,
                              })
                            }
                          >
                            <Star className="w-3.5 h-3.5 text-[#D97706]" />
                            <span>Rate</span>
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      <DishReviewsSheet
        open={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        item={reviewItem}
        orderPublicId={order.publicId}
        slug={order.slug}
      />
    </div>
  );
}
