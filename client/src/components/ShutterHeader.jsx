import { CheckCircle2, Lock, Menu } from 'lucide-react';
import { LangToggle } from './LangToggle.jsx';
import { BrandMark } from './BrandMark.jsx';
import { useT } from '../i18n/index.js';

export function ShutterHeader({
  stallName,
  isOpen = true,
  vendorLang,
  logoType,
  logoIcon,
  logoText,
  logoUrl,
  onOpenNav,
  rightSlot,
}) {
  const { t } = useT(vendorLang);

  return (
    <header className="bg-surface border-b border-border px-4 py-3 sticky top-0 z-30 shadow-card">
      <div className="max-w-content mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onOpenNav && (
            <button
              type="button"
              onClick={onOpenNav}
              aria-label="Open menu panel"
              className="lg:hidden w-10 h-10 rounded-md border border-border bg-surface-secondary text-text-primary inline-flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <BrandMark
            logoType={logoType}
            logoIcon={logoIcon}
            logoText={logoText}
            logoUrl={logoUrl}
            stallName={stallName}
            size="md"
          />
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-xl leading-tight font-bold text-text-primary truncate">
              {stallName}
            </h1>
            <div className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold">
              {isOpen ? (
                <span className="inline-flex items-center gap-1 text-success">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('shop.open')}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-danger">
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t('shop.closed')}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {rightSlot}
          <LangToggle vendorLang={vendorLang} />
        </div>
      </div>
    </header>
  );
}
