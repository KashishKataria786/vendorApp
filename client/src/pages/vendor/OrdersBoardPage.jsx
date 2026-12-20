import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronDown, ChevronUp, ClipboardList, Radio, VolumeX } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { formatClockTime } from '../../lib/time.js';
import { createVendorSocket } from '../../lib/socket.js';
import {
  playOrderChime,
  startLoopingAlert,
  stopLoopingAlert,
  unlockAudio,
} from '../../lib/sound.js';
import { acquireWakeLock, releaseWakeLock } from '../../lib/wakeLock.js';
import { requestNotificationPermission, showSystemNotification } from '../../lib/notifications.js';
import { useAuthStore } from '../../store/authStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { BRAND } from '../../config/brand.js';
import { useT } from '../../i18n/index.js';
import { OrderCard } from '../../components/OrderCard.jsx';
import { SoundPicker } from '../../components/SoundPicker.jsx';
import { StatTile } from '../../components/StatTile.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Sheet } from '../../components/ui/Sheet.jsx';
import { PageLoader } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { Badge } from '../../components/ui/Badge.jsx';

export default function OrdersBoardPage() {
  const { token, vendor } = useAuthStore();
  const { t } = useT(vendor?.language);
  const queryClient = useQueryClient();

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const soundEnabled = usePrefsStore((s) => s.vendorSoundEnabled);
  const setSoundEnabled = usePrefsStore((s) => s.setVendorSoundEnabled);
  const soundEffect = usePrefsStore((s) => s.vendorSoundEffect);
  const setSoundEffect = usePrefsStore((s) => s.setVendorSoundEffect);
  const [connected, setConnected] = useState(false);
  const [activeTab, setActiveTab] = useState('new');
  const [ringingIds, setRingingIds] = useState(() => new Set());
  const [cancelTarget, setCancelTarget] = useState(null);
  const [showFinished, setShowFinished] = useState(false);
  const [toast, setToast] = useState('');
  const [, setTick] = useState(0);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const soundEffectRef = useRef(soundEffect);
  soundEffectRef.current = soundEffect;
  const pendingRingRef = useRef(false);

  // Always keep sound ON by default and auto-unlock on first user gesture
  useEffect(() => {
    let active = true;
    const tryUnlock = async () => {
      if (!soundEnabledRef.current) return;
      const ok = await unlockAudio();
      if (active && ok) setAudioUnlocked(true);
      if (active && pendingRingRef.current && soundEnabledRef.current) {
        const played = await startLoopingAlert(soundEffectRef.current, {
          title: 'New Order Received',
          artist: vendor?.stallName || BRAND.name,
          onStop: () => setRingingIds(new Set()),
        });
        if (played) pendingRingRef.current = false;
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
  }, [vendor?.stallName]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['vendor-orders-today'],
    queryFn: () => apiFetch('/api/orders', { auth: true }),
  });

  const orders = data?.orders || [];

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    acquireWakeLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      releaseWakeLock();
    };
  }, []);

  function stopRinging() {
    pendingRingRef.current = false;
    stopLoopingAlert();
    setRingingIds(new Set());
  }

  async function startRinging(orderId) {
    setRingingIds((prev) => new Set([...prev, orderId]));
    if (!soundEnabledRef.current) return;

    const played = await startLoopingAlert(soundEffectRef.current, {
      title: 'New Order Received',
      artist: vendor?.stallName || BRAND.name,
      onStop: () => setRingingIds(new Set()),
    });
    if (!played) {
      pendingRingRef.current = true;
    }
  }

  useEffect(() => () => stopRinging(), []);

  useEffect(() => {
    if (!token) return;
    const socket = createVendorSocket(token);

    socket.on('connect', () => {
      setConnected(true);
      refetch();
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('order:new', (order) => {
      queryClient.setQueryData(['vendor-orders-today'], (old) => {
        const list = old?.orders || [];
        if (list.some((o) => o._id === order._id)) return old;
        return { ...old, orders: [order, ...list] };
      });
      startRinging(order._id);
      showSystemNotification(`New Order #${order.tokenNumber}`, {
        body: `${order.items?.length || 0} item(s) • ₹${order.total}`,
        tag: `order-new-${order._id}`,
        url: '/dashboard',
      });
    });

    socket.on('order:updated', (order) => {
      queryClient.setQueryData(['vendor-orders-today'], (old) => {
        const list = old?.orders || [];
        return {
          ...old,
          orders: list.map((o) => (o._id === order._id ? order : o)),
        };
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [token, queryClient, refetch]);

  const grouped = useMemo(() => {
    const res = { new: [], preparing: [], ready: [], finished: [] };
    for (const o of orders) {
      if (o.status === 'new') res.new.push(o);
      else if (o.status === 'preparing') res.preparing.push(o);
      else if (o.status === 'ready') res.ready.push(o);
      else res.finished.push(o);
    }
    return res;
  }, [orders]);

  const todayRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (o.total || 0), 0),
    [orders]
  );

  useEffect(() => {
    const count = grouped.new.length;
    document.title = count > 0 ? `(${count}) ${BRAND.name}` : BRAND.name;
    return () => {
      document.title = BRAND.name;
    };
  }, [grouped.new.length]);

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) =>
      apiFetch(`/api/orders/${id}/status`, {
        method: 'PATCH',
        auth: true,
        body: { status },
      }),
    onSuccess: (res) => {
      queryClient.setQueryData(['vendor-orders-today'], (old) => ({
        ...old,
        orders: (old?.orders || []).map((o) => (o._id === res.order._id ? res.order : o)),
      }));
      setCancelTarget(null);
    },
    onError: (err) => setToast(err.message),
  });

  const paymentMutation = useMutation({
    mutationFn: ({ id, paymentStatus }) =>
      apiFetch(`/api/orders/${id}/payment`, {
        method: 'PATCH',
        auth: true,
        body: { paymentStatus },
      }),
    onSuccess: (res) => {
      queryClient.setQueryData(['vendor-orders-today'], (old) => ({
        ...old,
        orders: (old?.orders || []).map((o) => (o._id === res.order._id ? res.order : o)),
      }));
    },
    onError: (err) => setToast(err.message),
  });

  async function handleEnableSound() {
    setSoundEnabled(true);
    requestNotificationPermission();
    const ok = await unlockAudio();
    if (ok) {
      setAudioUnlocked(true);
      if (ringingIds.size > 0 || pendingRingRef.current) {
        pendingRingRef.current = false;
        await startLoopingAlert(soundEffectRef.current, {
          title: 'New Order Received',
          artist: vendor?.stallName || BRAND.name,
          onStop: () => setRingingIds(new Set()),
        });
      } else {
        playOrderChime(soundEffectRef.current);
      }
    }
  }

  function renderColumn(list) {
    if (list.length === 0) {
      return (
        <div className="text-xs font-bold uppercase tracking-wider text-text-muted py-8 text-center bg-surface border border-dashed border-border rounded-card">
          No active tickets
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {list.map((order) => (
          <OrderCard
            key={order._id}
            order={order}
            vendorLang={vendor?.language}
            isRinging={ringingIds.has(order._id)}
            busy={statusMutation.isPending}
            onStatusChange={(id, status) => {
              stopRinging();
              statusMutation.mutate({ id, status });
            }}
            onTogglePayment={(id, paymentStatus) => paymentMutation.mutate({ id, paymentStatus })}
            onRequestCancel={(ord) => setCancelTarget(ord)}
          />
        ))}
      </div>
    );
  }

  const activeOrdersCount = grouped.new.length + grouped.preparing.length + grouped.ready.length;

  return (
    <div className="space-y-5">
      {/* Control & Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border rounded-card p-3">
        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-pill border text-[11px] font-bold uppercase tracking-wider ${
              connected
                ? 'bg-success-soft text-success border-success'
                : 'bg-warning-soft text-warning border-warning'
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{connected ? t('order.live') : t('order.reconnecting')}</span>
          </span>
          <span className="text-xs font-semibold text-text-secondary hidden sm:inline tabular-nums">
            {activeOrdersCount} active • {grouped.finished.length} finished
          </span>
        </div>

        <SoundPicker
          enabled={soundEnabled}
          onToggleEnabled={async (next) => {
            if (!next) {
              setSoundEnabled(false);
              stopRinging();
            } else {
              await handleEnableSound();
            }
          }}
          soundEffect={soundEffect}
          onSelectSound={(nextId) => {
            setSoundEffect(nextId);
            if (ringingIds.size > 0 && soundEnabledRef.current) {
              startLoopingAlert(nextId, {
                title: 'New Order Received',
                artist: vendor?.stallName || BRAND.name,
                onStop: () => setRingingIds(new Set()),
              });
            }
          }}
          label="Order Alert Sound"
        />
      </div>

      {ringingIds.size > 0 && (
        <button
          type="button"
          onClick={stopRinging}
          className="w-full min-h-[52px] px-4 py-3 rounded-md bg-brand text-text-on-brand border border-brand-strong shadow-elevated font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer new-order-pulse"
        >
          <VolumeX className="w-5 h-5" />
          <span>Stop Order Alert ({ringingIds.size})</span>
        </button>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatTile label={t('vendor.newCol')} value={grouped.new.length} accent={grouped.new.length > 0} />
        <StatTile label={t('vendor.preparingCol')} value={grouped.preparing.length} />
        <StatTile label={t('vendor.readyCol')} value={grouped.ready.length} />
        <StatTile label={t('stats.revenue')} value={formatRupees(todayRevenue)} />
      </div>

      {soundEnabled && !audioUnlocked && (
        <button
          type="button"
          onClick={handleEnableSound}
          className="w-full min-h-[44px] px-4 py-2 rounded-md bg-warning-soft text-warning border border-warning font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          <span>{t('vendor.soundBanner')}</span>
        </button>
      )}

      {isLoading ? (
        <PageLoader label="Loading live orders..." />
      ) : error ? (
        <div className="bg-surface border border-danger/30 rounded-card p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-danger">{error.message}</p>
          <Button variant="secondary" onClick={() => refetch()}>
            Retry Loading Orders
          </Button>
        </div>
      ) : activeOrdersCount === 0 && grouped.finished.length === 0 ? (
        <EmptyState icon={ClipboardList} message={t('empty.orders')} />
      ) : (
        <>
          <div className="md:hidden grid grid-cols-3 gap-1.5">
            {[
              { key: 'new', label: `${t('vendor.newCol')} (${grouped.new.length})` },
              { key: 'preparing', label: `${t('vendor.preparingCol')} (${grouped.preparing.length})` },
              { key: 'ready', label: `${t('vendor.readyCol')} (${grouped.ready.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[42px] px-2 rounded-md border font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-brand-strong text-text-on-brand border-border-strong'
                    : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="md:hidden">{renderColumn(grouped[activeTab])}</div>

          <div className="hidden md:grid md:grid-cols-3 gap-4 items-start">
            <section className="bg-surface-secondary/50 border border-border rounded-card p-3 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-text-primary">
                  {t('vendor.newCol')}
                </h3>
                <span className="px-2 py-0.5 bg-surface border border-border text-xs font-bold tabular-nums">
                  {grouped.new.length}
                </span>
              </div>
              {renderColumn(grouped.new)}
            </section>

            <section className="bg-surface-secondary/50 border border-border rounded-card p-3 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-text-primary">
                  {t('vendor.preparingCol')}
                </h3>
                <span className="px-2 py-0.5 bg-surface border border-border text-xs font-bold tabular-nums">
                  {grouped.preparing.length}
                </span>
              </div>
              {renderColumn(grouped.preparing)}
            </section>

            <section className="bg-surface-secondary/50 border border-border rounded-card p-3 space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <h3 className="font-display font-bold text-xs uppercase tracking-wider text-text-primary">
                  {t('vendor.readyCol')}
                </h3>
                <span className="px-2 py-0.5 bg-surface border border-border text-xs font-bold tabular-nums">
                  {grouped.ready.length}
                </span>
              </div>
              {renderColumn(grouped.ready)}
            </section>
          </div>

          {grouped.finished.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowFinished((s) => !s)}
                className="w-full min-h-[44px] px-4 rounded-md bg-surface border border-border flex items-center justify-between font-bold text-xs uppercase tracking-wider text-text-primary cursor-pointer hover:border-border-strong"
              >
                <span>
                  {t('vendor.finishedToday')} ({grouped.finished.length})
                </span>
                {showFinished ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showFinished && (
                <div className="mt-2 border border-border rounded-card bg-surface divide-y divide-divider">
                  {grouped.finished.map((o) => (
                    <div
                      key={o._id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-display text-base font-bold tabular-nums ${
                            o.status === 'cancelled' ? 'line-through text-danger' : 'text-text-primary'
                          }`}
                        >
                          #{o.tokenNumber}
                        </span>
                        <span className="text-xs font-mono text-text-secondary truncate">
                          {formatClockTime(o.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-sm tabular-nums text-text-primary">
                          {formatRupees(o.total)}
                        </span>
                        <Badge tone={o.status}>{t(`status.${o.status}`)}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      <Sheet
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title={cancelTarget ? t('vendor.cancelConfirm', { token: cancelTarget.tokenNumber }) : ''}
      >
        <div className="space-y-2.5">
          <Button
            variant="danger"
            fullWidth
            size="lg"
            loading={statusMutation.isPending}
            onClick={() =>
              cancelTarget &&
              statusMutation.mutate({ id: cancelTarget._id, status: 'cancelled' })
            }
          >
            {t('vendor.cancel')}
          </Button>
          <Button variant="secondary" fullWidth size="lg" onClick={() => setCancelTarget(null)}>
            {t('vendor.cancelKeep')}
          </Button>
        </div>
      </Sheet>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
