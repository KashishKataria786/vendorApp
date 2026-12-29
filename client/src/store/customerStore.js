import { create } from 'zustand';

const STORAGE_KEY = 'nukkad.customer';

export const CUSTOMER_PHONE_REGEX = /^[6-9]\d{9}$/;

function loadCustomer() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { name: '', phone: '' };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed?.name === 'string' ? parsed.name.trim().slice(0, 30) : '',
      phone: typeof parsed?.phone === 'string' ? parsed.phone.replace(/\D/g, '').slice(0, 10) : '',
    };
  } catch {
    return { name: '', phone: '' };
  }
}

export function isValidCustomerName(name) {
  return typeof name === 'string' && name.trim().length >= 1 && name.trim().length <= 30;
}

export function isValidCustomerPhone(phone) {
  return typeof phone === 'string' && CUSTOMER_PHONE_REGEX.test(phone.trim());
}

const initial = loadCustomer();

export const useCustomerStore = create((set) => ({
  name: initial.name,
  phone: initial.phone,
  saveProfile: (name, phone) => {
    const cleanName = String(name || '').trim().slice(0, 30);
    const cleanPhone = String(phone || '').replace(/\D/g, '').slice(0, 10);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ name: cleanName, phone: cleanPhone }));
    } catch {
      // ignore storage errors
    }
    set({ name: cleanName, phone: cleanPhone });
  },
  clearProfile: () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    set({ name: '', phone: '' });
  },
}));
