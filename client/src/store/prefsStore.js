import { create } from 'zustand';
import { applyCustomTheme, DEFAULT_CUSTOM_THEME } from '../lib/themes.js';

const LANG_KEY = 'nukkad.lang';
const THEME_KEY = 'nukkad.theme';
const CUSTOM_THEME_KEY = 'nukkad.customTheme';
const VENDOR_SOUND_KEY = 'nukkad.sound.vendor';
const CUSTOMER_SOUND_KEY = 'nukkad.sound.customer';
const VENDOR_SOUND_EFFECT_KEY = 'nukkad.soundEffect.vendor';
const CUSTOMER_SOUND_EFFECT_KEY = 'nukkad.soundEffect.customer';

function loadString(key) {
  try {
    return localStorage.getItem(key) || null;
  } catch {
    return null;
  }
}

function loadBoolDefaultTrue(key) {
  try {
    const val = localStorage.getItem(key);
    if (val === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

function loadCustomTheme() {
  try {
    const raw = localStorage.getItem(CUSTOM_THEME_KEY);
    if (!raw) return DEFAULT_CUSTOM_THEME;
    return { ...DEFAULT_CUSTOM_THEME, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CUSTOM_THEME;
  }
}

export const usePrefsStore = create((set, get) => ({
  language: loadString(LANG_KEY),
  theme: loadString(THEME_KEY) || 'day',
  customTheme: loadCustomTheme(),
  vendorSoundEnabled: loadBoolDefaultTrue(VENDOR_SOUND_KEY),
  customerSoundEnabled: loadBoolDefaultTrue(CUSTOMER_SOUND_KEY),
  vendorSoundEffect: loadString(VENDOR_SOUND_EFFECT_KEY) || 'chime',
  customerSoundEffect: loadString(CUSTOMER_SOUND_EFFECT_KEY) || 'ascending',
  setVendorSoundEnabled: (enabled) => {
    try {
      localStorage.setItem(VENDOR_SOUND_KEY, String(Boolean(enabled)));
    } catch {
      // ignore
    }
    set({ vendorSoundEnabled: Boolean(enabled) });
  },
  setCustomerSoundEnabled: (enabled) => {
    try {
      localStorage.setItem(CUSTOMER_SOUND_KEY, String(Boolean(enabled)));
    } catch {
      // ignore
    }
    set({ customerSoundEnabled: Boolean(enabled) });
  },
  setVendorSoundEffect: (soundId) => {
    try {
      localStorage.setItem(VENDOR_SOUND_EFFECT_KEY, soundId);
    } catch {
      // ignore
    }
    set({ vendorSoundEffect: soundId });
  },
  setCustomerSoundEffect: (soundId) => {
    try {
      localStorage.setItem(CUSTOMER_SOUND_EFFECT_KEY, soundId);
    } catch {
      // ignore
    }
    set({ customerSoundEffect: soundId });
  },
  setLanguage: (language) => {
    try {
      if (language) localStorage.setItem(LANG_KEY, language);
      else localStorage.removeItem(LANG_KEY);
    } catch {
      // ignore storage errors
    }
    set({ language });
  },
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      if (theme === 'night') {
        document.documentElement.setAttribute('data-theme', 'night');
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
      applyCustomTheme(get().customTheme);
    }
    set({ theme });
  },
  setCustomTheme: (customTheme) => {
    const merged = { ...DEFAULT_CUSTOM_THEME, ...customTheme };
    try {
      localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(merged));
    } catch {
      // ignore
    }
    applyCustomTheme(merged);
    set({ customTheme: merged });
  },
}));
