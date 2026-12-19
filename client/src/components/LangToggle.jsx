import { usePrefsStore } from '../store/prefsStore.js';
import { useT } from '../i18n/index.js';

export function LangToggle({ vendorLang }) {
  const { lang } = useT(vendorLang);
  const setLanguage = usePrefsStore((s) => s.setLanguage);

  return (
    <div
      className="inline-flex items-center rounded-md border border-border bg-surface-secondary p-0.5 text-xs font-bold"
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2.5 py-1 rounded-sm cursor-pointer transition-colors duration-150 ${
          lang === 'en'
            ? 'bg-brand text-text-on-brand'
            : 'text-text-secondary hover:text-text-primary'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('hi')}
        className={`px-2.5 py-1 rounded-sm cursor-pointer transition-colors duration-150 ${
          lang === 'hi'
            ? 'bg-brand text-text-on-brand'
            : 'text-text-secondary hover:text-text-primary'
        }`}
      >
        हिं
      </button>
    </div>
  );
}
