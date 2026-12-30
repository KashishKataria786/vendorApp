import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createVendorSocket } from '../lib/socket.js';
import {
  isAudioUnlocked,
  playOrderChime,
  startLoopingAlert,
  stopLoopingAlert,
  unlockAudio,
} from '../lib/sound.js';
import { acquireWakeLock, releaseWakeLock } from '../lib/wakeLock.js';
import { requestNotificationPermission, showSystemNotification } from '../lib/notifications.js';
import { useAuthStore } from '../store/authStore.js';
import { usePrefsStore } from '../store/prefsStore.js';
import { BRAND } from '../config/brand.js';

const VendorLiveContext = createContext(null);

export function VendorLiveProvider({ children }) {
  const { token, vendor } = useAuthStore();
  const queryClient = useQueryClient();

  const soundEnabled = usePrefsStore((s) => s.vendorSoundEnabled);
  const setSoundEnabled = usePrefsStore((s) => s.setVendorSoundEnabled);
  const soundEffect = usePrefsStore((s) => s.vendorSoundEffect);
  const setSoundEffect = usePrefsStore((s) => s.setVendorSoundEffect);

  const [connected, setConnected] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(() => isAudioUnlocked());
  const [ringingIds, setRingingIds] = useState(() => new Set());
  const [latestAlertOrder, setLatestAlertOrder] = useState(null);

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const soundEffectRef = useRef(soundEffect);
  soundEffectRef.current = soundEffect;
  const stallNameRef = useRef(vendor?.stallName || BRAND.name);
  stallNameRef.current = vendor?.stallName || BRAND.name;
  const pendingRingRef = useRef(false);
  const ringingIdsRef = useRef(ringingIds);
  ringingIdsRef.current = ringingIds;

  const stopRinging = useCallback(() => {
    pendingRingRef.current = false;
    stopLoopingAlert();
    setRingingIds(new Set());
    setLatestAlertOrder(null);
  }, []);

  const startRinging = useCallback(async (order) => {
    const orderId = typeof order === 'string' ? order : order?._id;
    if (orderId) {
      setRingingIds((prev) => {
        const next = new Set(prev);
        next.add(orderId);
        return next;
      });
    }
    if (order && typeof order === 'object') {
      setLatestAlertOrder(order);
    }

    if (!soundEnabledRef.current) return;

    const title =
      order && typeof order === 'object' && order.tokenNumber
        ? `New Order #${order.tokenNumber}`
        : 'New Order Received';

    const played = await startLoopingAlert(soundEffectRef.current, {
      title,
      artist: stallNameRef.current,
      onStop: () => {
        pendingRingRef.current = false;
        setRingingIds(new Set());
        setLatestAlertOrder(null);
      },
    });
    if (!played) {
      pendingRingRef.current = true;
    } else {
      pendingRingRef.current = false;
      setAudioUnlocked(true);
    }
  }, []);

  const enableSound = useCallback(async () => {
    setSoundEnabled(true);
    requestNotificationPermission();
    const ok = await unlockAudio();
    if (ok) {
      setAudioUnlocked(true);
      if (ringingIdsRef.current.size > 0 || pendingRingRef.current) {
        pendingRingRef.current = false;
        await startLoopingAlert(soundEffectRef.current, {
          title: latestAlertOrder?.tokenNumber
            ? `New Order #${latestAlertOrder.tokenNumber}`
            : 'New Order Received',
          artist: stallNameRef.current,
          onStop: () => {
            setRingingIds(new Set());
            setLatestAlertOrder(null);
          },
        });
      } else {
        playOrderChime(soundEffectRef.current);
      }
    }
  }, [setSoundEnabled, latestAlertOrder?.tokenNumber]);

  const toggleSound = useCallback(
    async (next) => {
      if (!next) {
        setSoundEnabled(false);
        stopRinging();
      } else {
        await enableSound();
      }
    },
    [setSoundEnabled, stopRinging, enableSound]
  );

  const selectSound = useCallback(
    (nextId) => {
      setSoundEffect(nextId);
      if (ringingIdsRef.current.size > 0 && soundEnabledRef.current) {
        startLoopingAlert(nextId, {
          title: latestAlertOrder?.tokenNumber
            ? `New Order #${latestAlertOrder.tokenNumber}`
            : 'New Order Received',
          artist: stallNameRef.current,
          onStop: () => {
            setRingingIds(new Set());
            setLatestAlertOrder(null);
          },
        });
      }
    },
    [setSoundEffect, latestAlertOrder?.tokenNumber]
  );

  // Auto-unlock audio on first user gesture anywhere in the vendor session
  useEffect(() => {
    if (!token) return;
    let active = true;
    const tryUnlock = async () => {
      if (!soundEnabledRef.current) return;
      const ok = await unlockAudio();
      if (active && ok) setAudioUnlocked(true);
      if (active && pendingRingRef.current && soundEnabledRef.current) {
        const played = await startLoopingAlert(soundEffectRef.current, {
          title: 'New Order Received',
          artist: stallNameRef.current,
          onStop: () => {
            setRingingIds(new Set());
            setLatestAlertOrder(null);
          },
        });
        if (played) pendingRingRef.current = false;
      }
    };
    tryUnlock();
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('touchstart', tryUnlock, { passive: true });
    window.addEventListener('keydown', tryUnlock, { passive: true });
    return () => {
      active = false;
      window.removeEventListener('pointerdown', tryUnlock);
      window.removeEventListener('touchstart', tryUnlock);
      window.removeEventListener('keydown', tryUnlock);
    };
  }, [token]);

  // Keep screen awake & sync orders when tab returns to foreground
  useEffect(() => {
    if (!token) return;
    acquireWakeLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        acquireWakeLock();
        queryClient.invalidateQueries({ queryKey: ['vendor-orders-today'] });
      }
    };
    const onFocus = () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-orders-today'] });
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      releaseWakeLock();
    };
  }, [token, queryClient]);

  // Persistent vendor socket for the entire login -> logout lifecycle
  useEffect(() => {
    if (!token) {
      setConnected(false);
      stopRinging();
      return undefined;
    }

    const socket = createVendorSocket(token);

    socket.on('connect', () => {
      setConnected(true);
      queryClient.invalidateQueries({ queryKey: ['vendor-orders-today'] });
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('order:new', (order) => {
      queryClient.setQueryData(['vendor-orders-today'], (old) => {
        const list = old?.orders || [];
        if (list.some((o) => o._id === order._id)) return old;
        return { ...(old || {}), orders: [order, ...list] };
      });
      startRinging(order);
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
          ...(old || {}),
          orders: list.map((o) => (o._id === order._id ? order : o)),
        };
      });
      if (order && order.status !== 'new' && ringingIdsRef.current.has(order._id)) {
        setRingingIds((prev) => {
          const next = new Set(prev);
          next.delete(order._id);
          if (next.size === 0) {
            pendingRingRef.current = false;
            stopLoopingAlert();
            setLatestAlertOrder(null);
          }
          return next;
        });
      }
    });

    socket.on('vendor:status', (payload) => {
      if (!payload || typeof payload.isOpen !== 'boolean') return;
      const currentVendor = useAuthStore.getState().vendor;
      if (currentVendor && currentVendor.isOpen !== payload.isOpen) {
        useAuthStore.getState().setVendor({
          ...currentVendor,
          isOpen: payload.isOpen,
        });
      }
      if (payload.slug) {
        queryClient.invalidateQueries({ queryKey: ['public-vendor', payload.slug] });
      }
      queryClient.invalidateQueries({ queryKey: ['public-vendors-directory'] });
    });

    return () => {
      socket.disconnect();
      setConnected(false);
      stopRinging();
      document.title = BRAND.name;
    };
  }, [token, queryClient, startRinging, stopRinging]);

  const value = useMemo(
    () => ({
      connected,
      audioUnlocked,
      ringingIds,
      latestAlertOrder,
      soundEnabled,
      soundEffect,
      startRinging,
      stopRinging,
      enableSound,
      toggleSound,
      selectSound,
    }),
    [
      connected,
      audioUnlocked,
      ringingIds,
      latestAlertOrder,
      soundEnabled,
      soundEffect,
      startRinging,
      stopRinging,
      enableSound,
      toggleSound,
      selectSound,
    ]
  );

  return <VendorLiveContext.Provider value={value}>{children}</VendorLiveContext.Provider>;
}

export function useVendorLive() {
  return useContext(VendorLiveContext);
}
