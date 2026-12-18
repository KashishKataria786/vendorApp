let wakeLockSentinel = null;

export async function acquireWakeLock() {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return null;
  try {
    wakeLockSentinel = await navigator.wakeLock.request('screen');
    return wakeLockSentinel;
  } catch {
    return null;
  }
}

export async function releaseWakeLock() {
  if (wakeLockSentinel) {
    try {
      await wakeLockSentinel.release();
    } catch {
      // ignore
    }
    wakeLockSentinel = null;
  }
}
