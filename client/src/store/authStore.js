import { create } from 'zustand';

const STORAGE_KEY = 'nukkad.auth';

function loadAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, vendor: null };
    return JSON.parse(raw);
  } catch {
    return { token: null, vendor: null };
  }
}

const initial = loadAuth();

export const useAuthStore = create((set) => ({
  token: initial.token || null,
  vendor: initial.vendor || null,
  setAuth: (token, vendor) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, vendor }));
    set({ token, vendor });
  },
  setVendor: (vendor) => {
    set((state) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: state.token, vendor }));
      return { vendor };
    });
  },
  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    set({ token: null, vendor: null });
  },
}));
