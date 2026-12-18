import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, BellOff, ChevronDown, ChevronUp, ClipboardList, Radio } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { formatClockTime } from '../../lib/time.js';
import { createVendorSocket } from '../../lib/socket.js';
import { playOrderChime, unlockAudio } from '../../lib/sound.js';
import { acquireWakeLock, releaseWakeLock } from '../../lib/wakeLock.js';
import { useAuthStore } from '../../store/authStore.js';
import { BRAND } from '../../config/brand.js';
import { useT } from '../../i18n/index.js';
import { OrderCard } from '../../components/OrderCard.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Sheet } from '../../components/ui/Sheet.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { Badge } from '../../components/ui/Badge.jsx';

export default function OrdersBoardPage() {
  const { token, vendor } = useAuthStore();
  const { t } = useT(vendor?.language);
  const queryClient = useQueryClient();

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [muted, setMuted] = useState(false);
  const [connected, setConnected] = useState(false);
  const [activeTab, setActiveTab] = useState('new');
  const [ringingIds, setRingingIds] = useState(() => new Set());
  const [cancelTarget, setCancelTarget] = useState(null);
  const [showFinished, setShowFinished] = useState(false);
  const [toast, setToast] = useState('');
  const [, setTick] = useState(0);

  const chimeTimerRef = useRef(null);
  const chimeCapRef = useRef(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['vendor-orders-today'],
    queryFn: () => apiFetch('/api/orders', { auth: true }),
  });

  const orders = data?.orders || [];

  // Re-render elapsed minutes every 30s
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 30000);
    return () => clearInterval(id);
  }, []);

  // Wake Lock while board is open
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
    if (chimeTimerRef.current) {
      clearInterval(chimeTimerRef.current);
      chimeTimerRef.current = null;
    }
    if (chimeCapRef.current) {
      clearTimeout(chimeCapRef.current);
      chimeCapRef.current = null;
    }
    setRingingIds(new Set());
  }

  function startRinging(orderId) {
    setRingingIds((prev) => new Set([...prev, orderId]));
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([200, 100, 200]);
    }
    if (!mutedRef.current) {
      playOrderChime();
    }
    if (!chimeTimerRef.current) {
      chimeTimerRef.current = setInterval(() => {
        if (!mutedRef.current) playOrderChime();
      }, 4000);
      chimeCapRef.current = setTimeout(stopRinging, 120000);
    }
  }

  // Stop ringing on any screen touch / pointerdown
  useEffect(() => {
    if (ringingIds.size === 0) return;
    const onTouch = () => stopRinging();
    window.addEventListener('pointerdown', onTouch, { once: true });
    return () => window.removeEventListener('pointerdown', onTouch);
  }, [ringingIds.size]);

  useEffect(() => () => stopRinging(), []);

  // Socket.io live updates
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

  // Tab title indicator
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
    const ok = await unlockAudio();
    if (ok) {
      setAudioUnlocked(true);
      setMuted(false);
      playOrderChime();
    }
  }

  function renderColumn(list) {
    if (list.length === 0) {
      return (
        <p className="text-sm text-muted py-6 text-center bg-paper border border-line rounded-card">
          —
        </p>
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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-sm font-bold">
          <Radio
            className={`w-4 h-4 ${connected ? 'text-pudina' : 'text-signboard'}`}
            aria-hidden="true"
          />
          <span className={connected ? 'text-pudina' : 'text-muted'}>
            {connected ? t('order.live') : t('order.reconnecting')}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!audioUnlocked) handleEnableSound();
            else setMuted((m) => !m);
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-pill bg-paper border border-ink text-sm font-bold cursor-pointer"
        >
          {muted || !audioUnlocked ? (
            <>
              <BellOff className="w-4 h-4 text-muted" />
              <span>{t('vendor.soundOff')}</span>
            </>
          ) : (
            <>
              <Bell className="w-4 h-4 text-pudina" />
              <span>{t('vendor.soundOn')}</span>
            </>
          )}
        </button>
      </div>

      {!audioUnlocked && (
        <button
          type="button"
          onClick={handleEnableSound}
          className="w-full min-h-[48px] px-4 py-2 rounded-card bg-signboard text-ink border-2 border-ink shadow-hard font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bell className="w-5 h-5" />
          <span>{t('vendor.soundBanner')}</span>
        </button>
      )}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : activeOrdersCount === 0 && grouped.finished.length === 0 ? (
        <EmptyState icon={ClipboardList} message={t('empty.orders')} />
      ) : (
        <>
          {/* Mobile tabs */}
          <div className="md:hidden grid grid-cols-3 gap-2">
            {[
              { key: 'new', label: `${t('vendor.newCol')} (${grouped.new.length})` },
              { key: 'preparing', label: `${t('vendor.preparingCol')} (${grouped.preparing.length})` },
              { key: 'ready', label: `${t('vendor.readyCol')} (${grouped.ready.length})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-[44px] px-2 rounded-btn border-2 font-bold text-sm cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-shutter text-white border-ink'
                    : 'bg-paper text-ink border-line'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="md:hidden">{renderColumn(grouped[activeTab])}</div>

          {/* Desktop 3 columns */}
          <div className="hidden md:grid md:grid-cols-3 gap-4 items-start">
            <section className="space-y-2">
              <h2 className="font-bold text-base px-1">
                {t('vendor.newCol')} ({grouped.new.length})
              </h2>
              {renderColumn(grouped.new)}
            </section>
            <section className="space-y-2">
              <h2 className="font-bold text-base px-1">
                {t('vendor.preparingCol')} ({grouped.preparing.length})
              </h2>
              {renderColumn(grouped.preparing)}
            </section>
            <section className="space-y-2">
              <h2 className="font-bold text-base px-1">
                {t('vendor.readyCol')} ({grouped.ready.length})
              </h2>
              {renderColumn(grouped.ready)}
            </section>
          </div>

          {grouped.finished.length > 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowFinished((s) => !s)}
                className="w-full min-h-[48px] px-4 rounded-card bg-paper border border-line flex items-center justify-between font-bold text-sm cursor-pointer"
              >
                <span>
                  {t('vendor.finishedToday')} ({grouped.finished.length})
                </span>
                {showFinished ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showFinished && (
                <div className="mt-2 space-y-2">
                  {grouped.finished.map((o) => (
                    <div
                      key={o._id}
                      className="bg-paper border border-line rounded-card px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-display text-xl tabular-nums ${
                            o.status === 'cancelled' ? 'line-through text-mirchi' : ''
                          }`}
                        >
                          #{o.tokenNumber}
                        </span>
                        <span className="text-sm text-muted truncate">
                          {formatClockTime(o.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold tabular-nums">{formatRupees(o.total)}</span>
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
        <div className="space-y-3">
          <Button
            variant="danger"
            fullWidth
            size="lg"
            disabled={statusMutation.isPending}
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
