import { create } from 'zustand';

const LANG_KEY = 'nukkad.lang';
const THEME_KEY = 'nukkad.theme';

function loadString(key) {
  try {
    return localStorage.getItem(key) || null;
  } catch {
    return null;
  }
}

export const usePrefsStore = create((set) => ({
  language: loadString(LANG_KEY),
  theme: loadString(THEME_KEY) || 'day',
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
    }
    set({ theme });
  },
}));
