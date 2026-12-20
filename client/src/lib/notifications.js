export function supportsNotifications() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export async function requestNotificationPermission() {
  if (!supportsNotifications()) return 'unsupported';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'default';
  }
}

export async function showSystemNotification(title, { body, tag, url } = {}) {
  if (!supportsNotifications() || Notification.permission !== 'granted') return false;

  const options = {
    body: body || '',
    tag: tag || 'nukkad-alert',
    renotify: true,
    requireInteraction: true,
    vibrate: [250, 120, 250],
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    data: { url: url || window.location.href },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return true;
      }
    }
  } catch {
    // Fall back to direct Notification constructor below
  }

  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}
