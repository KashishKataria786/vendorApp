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

export function makeCartLineId(menuItemId, variantLabel = '') {
  const clean = (variantLabel || '').trim();
  return clean ? `${menuItemId}::${clean}` : menuItemId;
}

export function loadCartFromStorage(slug) {
  try {
    const raw = localStorage.getItem(cartKey(slug));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((line) => ({
      ...line,
      variantLabel: line.variantLabel || '',
      lineId: line.lineId || makeCartLineId(line.menuItemId, line.variantLabel || ''),
    }));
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

  addItem: (slug, menuItem, variant = null) => {
    const current = get().slug === slug ? get().items : loadCartFromStorage(slug);
    const variantLabel = variant?.label || '';
    const unitPrice = variant?.price ?? menuItem.price;
    const lineId = makeCartLineId(menuItem._id, variantLabel);

    const existing = current.find((i) => (i.lineId || makeCartLineId(i.menuItemId, i.variantLabel)) === lineId);
    let next;
    if (existing) {
      if (existing.qty >= 20) return;
      next = current.map((i) =>
        (i.lineId || makeCartLineId(i.menuItemId, i.variantLabel)) === lineId
          ? { ...i, qty: i.qty + 1 }
          : i
      );
    } else {
      if (current.length >= 15) return;
      next = [
        ...current,
        {
          lineId,
          menuItemId: menuItem._id,
          variantLabel,
          name: menuItem.name,
          price: unitPrice,
          emoji: menuItem.emoji,
          qty: 1,
        },
      ];
    }
    saveCartToStorage(slug, next);
    set({ slug, items: next });
  },

  setQty: (slug, lineIdOrMenuItemId, qty) => {
    const current = get().slug === slug ? get().items : loadCartFromStorage(slug);
    const matches = (i) =>
      i.lineId === lineIdOrMenuItemId ||
      makeCartLineId(i.menuItemId, i.variantLabel) === lineIdOrMenuItemId;

    const next =
      qty <= 0
        ? current.filter((i) => !matches(i))
        : current.map((i) => (matches(i) ? { ...i, qty: Math.min(20, qty) } : i));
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
    const priceChanges = [];
    const next = [];

    for (const line of current) {
      const fresh = byId.get(line.menuItemId);
      const displayName = line.variantLabel ? `${line.name} (${line.variantLabel})` : line.name;
      if (!fresh || !fresh.isAvailable) {
        removedNames.push(displayName);
        continue;
      }

      const hasVariants = Array.isArray(fresh.variants) && fresh.variants.length > 0;
      if (hasVariants) {
        const matched = line.variantLabel
          ? fresh.variants.find(
              (v) => v.label.trim().toLowerCase() === line.variantLabel.trim().toLowerCase()
            )
          : fresh.variants[0];
        if (!matched) {
          removedNames.push(displayName);
          continue;
        }
        if (matched.price !== line.price) {
          priceChanges.push(`${fresh.name} (${matched.label}): ₹${line.price} → ₹${matched.price}`);
        }
        next.push({
          ...line,
          lineId: makeCartLineId(fresh._id, matched.label),
          variantLabel: matched.label,
          name: fresh.name,
          price: matched.price,
          emoji: fresh.emoji,
        });
      } else {
        if (fresh.price !== line.price) {
          priceChanges.push(`${fresh.name}: ₹${line.price} → ₹${fresh.price}`);
        }
        next.push({
          ...line,
          lineId: makeCartLineId(fresh._id, ''),
          variantLabel: '',
          name: fresh.name,
          price: fresh.price,
          emoji: fresh.emoji,
        });
      }
    }

    saveCartToStorage(slug, next);
    set({ slug, items: next });
    return { removed: removedNames, priceChanges };
  },
}));
