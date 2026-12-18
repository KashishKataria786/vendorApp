import { Lock, CheckCircle2 } from 'lucide-react';
import { LangToggle } from './LangToggle.jsx';
import { useT } from '../i18n/index.js';

export function ShutterHeader({ stallName, isOpen = true, vendorLang, rightSlot }) {
  const { t } = useT(vendorLang);

  return (
    <header
      className={`shutter-surface border-b-2 border-ink px-4 py-4 ${
        isOpen ? 'shutter-bg text-white' : 'shutter-bg-closed text-white'
      }`}
    >
      <div className="max-w-3xl mx-auto flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-[30px] leading-[36px] text-signboard truncate">
            {stallName}
          </h1>
          <div className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-white">
            {isOpen ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-signboard shrink-0" aria-hidden="true" />
                <span>{t('shop.open')}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('shop.closed')}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
          <LangToggle vendorLang={vendorLang} onBlue />
        </div>
      </div>
    </header>
  );
}
