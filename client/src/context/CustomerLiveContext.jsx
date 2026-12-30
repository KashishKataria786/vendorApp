import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createPublicSocket } from '../lib/socket.js';
import {
  isAudioUnlocked,
  playReadyChime,
  startLoopingAlert,
  stopLoopingAlert,
  unlockAudio,
} from '../lib/sound.js';
import { requestNotificationPermission, showSystemNotification } from '../lib/notifications.js';
import { usePrefsStore } from '../store/prefsStore.js';
import { BRAND } from '../config/brand.js';

const CustomerLiveContext = createContext(null);

export function CustomerLiveProvider({ children }) {
  const queryClient = useQueryClient();

  const soundEnabled = usePrefsStore((s) => s.customerSoundEnabled);
  const setSoundEnabled = usePrefsStore((s) => s.setCustomerSoundEnabled);
  const soundEffect = usePrefsStore((s) => s.customerSoundEffect);
  const setSoundEffect = usePrefsStore((s) => s.setCustomerSoundEffect);

  const [connected, setConnected] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(() => isAudioUnlocked());
  const [readyAlerts, setReadyAlerts] = useState([]);
  const [latestStatuses, setLatestStatuses] = useState({});
  const [watchedCount, setWatchedCount] = useState(0);

  const socketRef = useRef(null);
  const watchedMapRef = useRef(new Map()); // publicId -> { tokenNumber, stallName }
  const watchedShopsRef = useRef(new Set()); // slug
  const notifiedReadyRef = useRef(new Set());
  const pendingReadyAlertRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const soundEffectRef = useRef(soundEffect);
  soundEffectRef.current = soundEffect;
  const readyAlertsRef = useRef(readyAlerts);
  readyAlertsRef.current = readyAlerts;

  const ensureSocket = useCallback(() => {
    if (socketRef.current) return socketRef.current;

    const socket = createPublicSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      for (const publicId of watchedMapRef.current.keys()) {
        socket.emit('order:watch', { publicId }, () => {});
        queryClient.invalidateQueries({ queryKey: ['public-order', publicId] });
      }
      for (const slug of watchedShopsRef.current) {
        socket.emit('shop:watch', { slug }, () => {});
        queryClient.invalidateQueries({ queryKey: ['public-vendor', slug] });
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('vendor:status', (payload) => {
      const slug = payload?.slug;
      if (!slug) return;
      queryClient.setQueryData(['public-vendor', slug], (old) => {
        if (!old?.vendor) return old;
        return {
          ...old,
          vendor: {
            ...old.vendor,
            isOpen: payload.isOpen,
            isScheduledClosed: payload.isScheduledClosed,
            scheduleEnabled: payload.scheduleEnabled,
            nextOpenLabel: payload.nextOpenLabel,
            openTime: payload.openTime ?? old.vendor.openTime,
            closeTime: payload.closeTime ?? old.vendor.closeTime,
            openDays: payload.openDays ?? old.vendor.openDays,
          },
        };
      });
      queryClient.invalidateQueries({ queryKey: ['public-vendors-directory'] });
    });

    socket.on('order:status', (payload) => {
      const publicId = payload?.publicId;
      if (!publicId) return;

      setLatestStatuses((prev) => ({
        ...prev,
        [publicId]: {
          status: payload.status,
          paymentStatus: payload.paymentStatus,
        },
      }));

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

      const meta = watchedMapRef.current.get(publicId) || {};
      const tokenNumber = payload.tokenNumber ?? meta.tokenNumber ?? '';
      const stallName = payload.stallName ?? meta.stallName ?? BRAND.name;

      if (payload.status === 'ready') {
        if (!notifiedReadyRef.current.has(publicId)) {
          notifiedReadyRef.current.add(publicId);
          const alertObj = { publicId, tokenNumber, stallName };
          setReadyAlerts((prev) =>
            prev.some((a) => a.publicId === publicId) ? prev : [...prev, alertObj]
          );

          showSystemNotification(
            tokenNumber ? `Token #${tokenNumber} is Ready!` : 'Your Order is Ready!',
            {
              body: `Collect your order from ${stallName}.`,
              tag: `order-ready-${publicId}`,
              url: `/order/${publicId}`,
            }
          );

          if (soundEnabledRef.current) {
            startLoopingAlert(soundEffectRef.current, {
              title: tokenNumber ? `Token #${tokenNumber} Ready to Collect` : 'Order Ready',
              artist: stallName,
              onStop: () => {
                pendingReadyAlertRef.current = null;
                setReadyAlerts([]);
              },
            }).then((played) => {
              if (!played) {
                pendingReadyAlertRef.current = alertObj;
              } else {
                pendingReadyAlertRef.current = null;
                setAudioUnlocked(true);
              }
            });
          }
        }
      } else if (payload.status === 'done' || payload.status === 'cancelled') {
        setReadyAlerts((prev) => {
          const next = prev.filter((a) => a.publicId !== publicId);
          if (next.length === 0) {
            pendingReadyAlertRef.current = null;
            stopLoopingAlert();
          }
          return next;
        });
      }
    });

    return socket;
  }, [queryClient]);

  const stopCustomerAlert = useCallback((publicId) => {
    pendingReadyAlertRef.current = null;
    if (publicId) {
      setReadyAlerts((prev) => {
        const next = prev.filter((a) => a.publicId !== publicId);
        if (next.length === 0) stopLoopingAlert();
        return next;
      });
    } else {
      stopLoopingAlert();
      setReadyAlerts([]);
    }
  }, []);

  const triggerReadyAlert = useCallback(async ({ publicId, tokenNumber, stallName }) => {
    if (!publicId || notifiedReadyRef.current.has(publicId)) return;
    notifiedReadyRef.current.add(publicId);
    const alertObj = {
      publicId,
      tokenNumber: tokenNumber ?? '',
      stallName: stallName || BRAND.name,
    };
    setReadyAlerts((prev) =>
      prev.some((a) => a.publicId === publicId) ? prev : [...prev, alertObj]
    );

    showSystemNotification(
      alertObj.tokenNumber ? `Token #${alertObj.tokenNumber} is Ready!` : 'Your Order is Ready!',
      {
        body: `Collect your order from ${alertObj.stallName}.`,
        tag: `order-ready-${publicId}`,
        url: `/order/${publicId}`,
      }
    );

    if (soundEnabledRef.current) {
      const played = await startLoopingAlert(soundEffectRef.current, {
        title: alertObj.tokenNumber
          ? `Token #${alertObj.tokenNumber} Ready to Collect`
          : 'Order Ready',
        artist: alertObj.stallName,
        onStop: () => {
          pendingReadyAlertRef.current = null;
          setReadyAlerts([]);
        },
      });
      if (!played) {
        pendingReadyAlertRef.current = alertObj;
      } else {
        pendingReadyAlertRef.current = null;
        setAudioUnlocked(true);
      }
    }
  }, []);

  const watchOrder = useCallback(
    (publicId, meta = {}) => {
      if (!publicId) return;
      const existing = watchedMapRef.current.get(publicId) || {};
      watchedMapRef.current.set(publicId, {
        tokenNumber: meta.tokenNumber ?? existing.tokenNumber ?? '',
        stallName: meta.stallName ?? existing.stallName ?? BRAND.name,
      });
      setWatchedCount(watchedMapRef.current.size);
      const socket = ensureSocket();
      if (socket.connected) {
        socket.emit('order:watch', { publicId }, () => {});
      }
    },
    [ensureSocket]
  );

  const connectPublic = useCallback(() => {
    ensureSocket();
  }, [ensureSocket]);

  const watchShop = useCallback(
    (slug) => {
      if (!slug) return;
      const clean = String(slug).toLowerCase();
      watchedShopsRef.current.add(clean);
      const socket = ensureSocket();
      if (socket.connected) {
        socket.emit('shop:watch', { slug: clean }, () => {});
      }
    },
    [ensureSocket]
  );

  const enableSound = useCallback(async () => {
    setSoundEnabled(true);
    requestNotificationPermission();
    const ok = await unlockAudio();
    if (ok) {
      setAudioUnlocked(true);
      const active = readyAlertsRef.current[0] || pendingReadyAlertRef.current;
      if (active) {
        pendingReadyAlertRef.current = null;
        await startLoopingAlert(soundEffectRef.current, {
          title: active.tokenNumber
            ? `Token #${active.tokenNumber} Ready to Collect`
            : 'Order Ready',
          artist: active.stallName || BRAND.name,
          onStop: () => setReadyAlerts([]),
        });
      } else {
        playReadyChime(soundEffectRef.current);
      }
    }
  }, [setSoundEnabled]);

  const toggleSound = useCallback(
    async (next) => {
      if (!next) {
        setSoundEnabled(false);
        stopCustomerAlert();
      } else {
        await enableSound();
      }
    },
    [setSoundEnabled, stopCustomerAlert, enableSound]
  );

  const selectSound = useCallback(
    (nextId) => {
      setSoundEffect(nextId);
      const active = readyAlertsRef.current[0];
      if (active && soundEnabledRef.current) {
        startLoopingAlert(nextId, {
          title: active.tokenNumber
            ? `Token #${active.tokenNumber} Ready to Collect`
            : 'Order Ready',
          artist: active.stallName || BRAND.name,
          onStop: () => setReadyAlerts([]),
        });
      }
    },
    [setSoundEffect]
  );

  // Auto-unlock audio on first user gesture anywhere in the app (mobile + desktop)
  useEffect(() => {
    let active = true;
    const tryUnlock = async () => {
      if (!soundEnabledRef.current) return;
      const ok = await unlockAudio();
      if (active && ok) {
        setAudioUnlocked(true);
        const pending = pendingReadyAlertRef.current;
        if (pending) {
          const played = await startLoopingAlert(soundEffectRef.current, {
            title: pending.tokenNumber
              ? `Token #${pending.tokenNumber} Ready to Collect`
              : 'Order Ready',
            artist: pending.stallName || BRAND.name,
            onStop: () => setReadyAlerts([]),
          });
          if (played) pendingReadyAlertRef.current = null;
        }
      }
    };
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('touchstart', tryUnlock, { passive: true });
    window.addEventListener('keydown', tryUnlock, { passive: true });
    return () => {
      active = false;
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('touchstart', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    };
  }, []);

  // Re-sync watched orders when tab becomes visible again (mobile sleep / tab switch)
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        for (const publicId of watchedMapRef.current.keys()) {
          queryClient.invalidateQueries({ queryKey: ['public-order', publicId] });
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onVisibility);
    };
  }, [queryClient]);

  // Update tab title when a customer order is ready
  useEffect(() => {
    if (readyAlerts.length > 0) {
      const first = readyAlerts[0];
      document.title = first.tokenNumber
        ? `READY #${first.tokenNumber} • ${BRAND.name}`
        : `ORDER READY • ${BRAND.name}`;
    } else if (watchedCount > 0) {
      document.title = BRAND.name;
    }
  }, [readyAlerts, watchedCount]);

  // Cleanup on full unmount
  useEffect(
    () => () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    },
    []
  );

  const value = useMemo(
    () => ({
      connected,
      audioUnlocked,
      readyAlerts,
      isRinging: readyAlerts.length > 0,
      latestStatuses,
      soundEnabled,
      soundEffect,
      connectPublic,
      watchShop,
      watchOrder,
      triggerReadyAlert,
      stopCustomerAlert,
      enableSound,
      toggleSound,
      selectSound,
    }),
    [
      connected,
      audioUnlocked,
      readyAlerts,
      latestStatuses,
      soundEnabled,
      soundEffect,
      connectPublic,
      watchShop,
      watchOrder,
      triggerReadyAlert,
      stopCustomerAlert,
      enableSound,
      toggleSound,
      selectSound,
    ]
  );

  return <CustomerLiveContext.Provider value={value}>{children}</CustomerLiveContext.Provider>;
}

export function useCustomerLive() {
  return useContext(CustomerLiveContext);
}
