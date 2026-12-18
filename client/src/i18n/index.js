import en from './en.json';
import hi from './hi.json';
import { usePrefsStore } from '../store/prefsStore.js';

const dicts = { en, hi };

export function resolveLanguage(savedLang, vendorLang) {
  if (savedLang === 'en' || savedLang === 'hi') return savedLang;
  if (vendorLang === 'en' || vendorLang === 'hi') return vendorLang;
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('hi')) {
    return 'hi';
  }
  return 'en';
}

export function translate(lang, key, vars = {}) {
  const dict = dicts[lang] || dicts.en;
  let str = dict[key] ?? dicts.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}

export function useT(vendorLang) {
  const savedLang = usePrefsStore((s) => s.language);
  const lang = resolveLanguage(savedLang, vendorLang);
  const t = (key, vars) => translate(lang, key, vars);
  return { t, lang };
}
