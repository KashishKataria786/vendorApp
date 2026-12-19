import { create } from 'zustand';

function cartKey(slug) {
  return `nukkad.cart.${slug}`;
}

function recentKey(slug) {
  return `nukkad.recent.${slug}`;
}

function recentListKey(slug) {
  return `nukkad.recentList.${slug}`;
}

export function loadCartFromStorage(slug) {
  try {
    const raw = localStorage.getItem(cartKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCartToStorage(slug, items) {
  try {
    if (items.length === 0) {
      localStorage.removeItem(cartKey(slug));
    } else {
      localStorage.setItem(cartKey(slug), JSON.stringify(items));
    }
  } catch {
    // ignore storage errors
  }
}

export function saveRecentOrder(slug, orderSummary) {
  try {
    localStorage.setItem(recentKey(slug), JSON.stringify(orderSummary));
    const existing = loadRecentOrders(slug).filter((o) => o.publicId !== orderSummary.publicId);
    const updated = [orderSummary, ...existing].slice(0, 6);
    localStorage.setItem(recentListKey(slug), JSON.stringify(updated));
  } catch {
    // ignore
  }
}

export function loadRecentOrder(slug) {
  try {
    const raw = localStorage.getItem(recentKey(slug));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loadRecentOrders(slug) {
  try {
    const raw = localStorage.getItem(recentListKey(slug));
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
    const single = loadRecentOrder(slug);
    return single ? [single] : [];
  } catch {
    return [];
  }
}

export const useCartStore = create((set, get) => ({
  slug: null,
  items: [],

  initSlug: (slug) => {
    if (get().slug === slug) return;
    set({ slug, items: loadCartFromStorage(slug) });
  },

  addItem: (slug, menuItem) => {
    const current = get().slug === slug ? get().items : loadCartFromStorage(slug);
    const existing = current.find((i) => i.menuItemId === menuItem._id);
    let next;
    if (existing) {
      if (existing.qty >= 20) return;
      next = current.map((i) =>
        i.menuItemId === menuItem._id ? { ...i, qty: i.qty + 1 } : i
      );
    } else {
      if (current.length >= 15) return;
      next = [
        ...current,
        {
          menuItemId: menuItem._id,
          name: menuItem.name,
          price: menuItem.price,
          emoji: menuItem.emoji,
          qty: 1,
        },
      ];
    }
    saveCartToStorage(slug, next);
    set({ slug, items: next });
  },

  setQty: (slug, menuItemId, qty) => {
    const current = get().slug === slug ? get().items : loadCartFromStorage(slug);
    const next =
      qty <= 0
        ? current.filter((i) => i.menuItemId !== menuItemId)
        : current.map((i) =>
            i.menuItemId === menuItemId ? { ...i, qty: Math.min(20, qty) } : i
          );
    saveCartToStorage(slug, next);
    set({ slug, items: next });
  },

  clearCart: (slug) => {
    saveCartToStorage(slug, []);
    set({ slug, items: [] });
  },

  syncWithMenu: (slug, menuItems) => {
    const current = get().slug === slug ? get().items : loadCartFromStorage(slug);
    const byId = new Map(menuItems.map((m) => [m._id, m]));
    const removedNames = [];
    const next = [];

    for (const line of current) {
      const fresh = byId.get(line.menuItemId);
      if (!fresh || !fresh.isAvailable) {
        removedNames.push(line.name);
      } else {
        next.push({
          ...line,
          name: fresh.name,
          price: fresh.price,
          emoji: fresh.emoji,
        });
      }
    }

    if (removedNames.length > 0 || next.length !== current.length) {
      saveCartToStorage(slug, next);
      set({ slug, items: next });
    }
    return removedNames;
  },
}));
