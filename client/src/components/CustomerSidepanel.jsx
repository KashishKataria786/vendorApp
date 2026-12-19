import { Link } from 'react-router-dom';
import { ArrowLeft, ClipboardList, Info, Layers, UtensilsCrossed, X } from 'lucide-react';
import { useT } from '../i18n/index.js';
import { BrandMark } from './BrandMark.jsx';
import { Badge } from './ui/Badge.jsx';

export function CustomerSidepanel({
  vendor,
  activeView,
  onSelectView,
  categories = [],
  selectedCat,
  onSelectCat,
  recentOrdersCount = 0,
  mobileOpen,
  onCloseMobile,
}) {
  const { t } = useT(vendor?.language);

  const navButtons = [
    { id: 'menu', icon: UtensilsCrossed, label: t('customer.navMenu') },
    {
      id: 'orders',
      icon: ClipboardList,
      label: t('customer.navOrders'),
      badge: recentOrdersCount > 0 ? recentOrdersCount : null,
    },
    { id: 'info', icon: Info, label: t('customer.navInfo') },
  ];

  const content = (
    <div className="flex flex-col h-full bg-sidebar-bg text-sidebar-text">
      <div className="p-4 border-b border-sidebar-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark
            logoType={vendor?.logoType}
            logoIcon={vendor?.logoIcon}
            logoText={vendor?.logoText}
            logoUrl={vendor?.logoUrl}
            stallName={vendor?.stallName}
            size="sm"
          />
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-sidebar-text truncate">
              {vendor?.stallName}
            </p>
            <p className="text-[11px] font-mono text-sidebar-muted truncate">/v/{vendor?.slug}</p>
          </div>
        </div>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close panel"
            className="lg:hidden w-8 h-8 rounded-md border border-sidebar-border inline-flex items-center justify-center text-sidebar-muted hover:text-sidebar-text cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-3 space-y-1 border-b border-sidebar-border">
        <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-sidebar-muted">
          Views
        </p>
        {navButtons.map((btn) => {
          const isActive = activeView === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                onSelectView(btn.id);
                onCloseMobile?.();
              }}
              className={`w-full px-3 py-2.5 rounded-md text-xs font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-brand text-text-on-brand shadow-card'
                  : 'bg-transparent text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <btn.icon className="w-4 h-4 shrink-0" />
                <span>{btn.label}</span>
              </span>
              {btn.badge !== null && btn.badge !== undefined && (
                <span className="px-2 py-0.5 bg-white/20 text-xs font-bold rounded-pill tabular-nums">
                  {btn.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {categories.length > 0 && onSelectCat && (
        <div className="p-3 flex-1 overflow-y-auto space-y-1">
          <p className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-sidebar-muted flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5" />
            <span>{t('customer.categories')}</span>
          </p>
          <button
            type="button"
            onClick={() => {
              onSelectView('menu');
              onSelectCat('__ALL__');
              onCloseMobile?.();
            }}
            className={`w-full px-3 py-2 rounded-md text-left text-sm font-medium transition-colors cursor-pointer ${
              activeView === 'menu' && selectedCat === '__ALL__'
                ? 'bg-sidebar-surface text-sidebar-text font-bold'
                : 'text-sidebar-muted hover:bg-sidebar-surface/60 hover:text-sidebar-text'
            }`}
          >
            {t('menu.all')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => {
                onSelectView('menu');
                onSelectCat(cat);
                onCloseMobile?.();
              }}
              className={`w-full px-3 py-2 rounded-md text-left text-sm font-medium transition-colors cursor-pointer truncate ${
                activeView === 'menu' && selectedCat === cat
                  ? 'bg-sidebar-surface text-sidebar-text font-bold'
                  : 'text-sidebar-muted hover:bg-sidebar-surface/60 hover:text-sidebar-text'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      <div className="p-3 border-t border-sidebar-border mt-auto space-y-2.5 bg-sidebar-surface/50">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-sidebar-muted">Status</span>
          <Badge tone={vendor?.isOpen ? 'ready' : 'cancelled'}>
            {vendor?.isOpen ? t('vendor.open') : t('vendor.closed')}
          </Badge>
        </div>
        <Link
          to="/#stalls"
          className="w-full px-3 py-2 rounded-md border border-sidebar-border bg-sidebar-surface text-xs font-bold text-sidebar-text hover:border-brand flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('customer.directory')}</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-border sticky top-[65px] h-[calc(100dvh-65px)] flex-col">
        {content}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/55"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full shadow-elevated">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
