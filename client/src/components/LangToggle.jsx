import { usePrefsStore } from '../store/prefsStore.js';
import { useT } from '../i18n/index.js';

export function LangToggle({ vendorLang, onBlue = false }) {
  const { lang } = useT(vendorLang);
  const setLanguage = usePrefsStore((s) => s.setLanguage);

  return (
    <div
      className={`inline-flex items-center rounded-pill border p-0.5 text-xs font-bold ${
        onBlue ? 'border-white/40 bg-ink/20 text-white' : 'border-line bg-paper text-ink'
      }`}
      role="group"
      aria-label="Language"
    >
      <button
        type="button"
        onClick={() => setLanguage('en')}
        className={`px-2.5 py-1 rounded-pill cursor-pointer transition-colors ${
          lang === 'en'
            ? onBlue
              ? 'bg-signboard text-ink'
              : 'bg-shutter text-white'
            : ''
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('hi')}
        className={`px-2.5 py-1 rounded-pill cursor-pointer transition-colors ${
          lang === 'hi'
            ? onBlue
              ? 'bg-signboard text-ink'
              : 'bg-shutter text-white'
            : ''
        }`}
      >
        हिं
      </button>
    </div>
  );
}
