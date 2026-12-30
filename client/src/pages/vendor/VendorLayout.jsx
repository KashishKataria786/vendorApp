import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  ClipboardList,
  ExternalLink,
  History,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Radio,
  Settings,
  Sun,
  UtensilsCrossed,
  VolumeX,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { apiFetch } from '../../lib/api.js';
import { applyCustomTheme } from '../../lib/themes.js';
import { useT } from '../../i18n/index.js';
import { BRAND } from '../../config/brand.js';
import { VendorLiveProvider, useVendorLive } from '../../context/VendorLiveContext.jsx';
import { LangToggle } from '../../components/LangToggle.jsx';
import { BrandMark } from '../../components/BrandMark.jsx';
import { VendorSettingsModal } from '../../components/VendorSettingsModal.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

export default function VendorLayout() {
  return (
    <VendorLiveProvider>
      <VendorLayoutInner />
    </VendorLiveProvider>
  );
}

function VendorLayoutInner() {
  const { token, vendor, setVendor, logout } = useAuthStore();
  const { theme, setTheme, setCustomTheme } = usePrefsStore();
  const { t } = useT(vendor?.language);
  const navigate = useNavigate();
  const location = useLocation();
  const {
    connected,
    audioUnlocked,
    soundEnabled,
    ringingIds,
    latestAlertOrder,
    stopRinging,
    enableSound,
  } = useVendorLive();

  const { data: ordersData } = useQuery({
    queryKey: ['vendor-orders-today'],
    queryFn: () => apiFetch('/api/orders', { auth: true }),
    enabled: Boolean(token),
  });

  const newOrdersCount = (ordersData?.orders || []).filter((o) => o.status === 'new').length;

  useEffect(() => {
    document.title = newOrdersCount > 0 ? `(${newOrdersCount}) ${BRAND.name}` : BRAND.name;
    return () => {
      document.title = BRAND.name;
    };
  }, [newOrdersCount]);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    apiFetch('/api/vendor/me', { auth: true })
      .then((res) => {
        setVendor(res.vendor);
        if (res.vendor) {
          setCustomTheme({
            themePrimary: res.vendor.themePrimary,
            themeSurface: res.vendor.themeSurface,
            themeInk: res.vendor.themeInk,
            themeSidebar: res.vendor.themeSidebar,
            customerLayout: res.vendor.customerLayout,
            cardRadius: res.vendor.cardRadius,
          });
        }
      })
      .catch(() => {});
  }, [token, navigate, setVendor, setCustomTheme]);

  useEffect(() => {
    if (vendor) {
      applyCustomTheme(vendor);
    }
  }, [vendor]);

  if (!token) return null;

  const navItems = [
    { to: '/dashboard', end: true, icon: ClipboardList, label: t('vendor.tabOrders') },
    { to: '/dashboard/menu', icon: UtensilsCrossed, label: t('vendor.tabMenu') },
    { to: '/dashboard/today', icon: BarChart3, label: t('vendor.tabToday') },
    { to: '/dashboard/history', icon: History, label: t('vendor.tabHistory') },
    { to: '/dashboard/qr', icon: QrCode, label: t('vendor.tabQr') },
  ];

  const currentNav =
    navItems.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    ) || navItems[0];

  async function toggleOpen() {
    if (!vendor) return;
    const nextOpen = !vendor.isOpen;
    setVendor({ ...vendor, isOpen: nextOpen });
    try {
      const res = await apiFetch('/api/vendor/me', {
        method: 'PATCH',
        auth: true,
        body: { isOpen: nextOpen },
      });
      setVendor(res.vendor);
    } catch {
      setVendor({ ...vendor, isOpen: !nextOpen });
    }
  }

  function handleLogout() {
    stopRinging();
    logout();
    navigate('/login', { replace: true });
  }

  const sidebarBody = (isMobile = false) => (
    <div className="flex flex-col h-full bg-sidebar-bg text-sidebar-text select-none">
      <div className="h-16 px-3.5 border-b border-sidebar-border flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <BrandMark
            logoType={vendor?.logoType}
            logoIcon={vendor?.logoIcon}
            logoText={vendor?.logoText}
            logoUrl={vendor?.logoUrl}
            stallName={vendor?.stallName || BRAND.partnerName}
            size="md"
          />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-sidebar-text truncate leading-tight">
                {vendor?.stallName || BRAND.partnerName}
              </p>
              <p className="text-[11px] font-mono text-sidebar-muted truncate">
                {vendor?.slug ? `/v/${vendor.slug}` : BRAND.name}
              </p>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close sidebar"
            className="w-8 h-8 rounded-md border border-sidebar-border text-sidebar-muted hover:text-sidebar-text inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto" aria-label="Vendor console">
        {(!collapsed || isMobile) && (
          <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-sidebar-muted">
            Console
          </p>
        )}
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => isMobile && setMobileNavOpen(false)}
            title={collapsed && !isMobile ? item.label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-brand text-text-on-brand shadow-card'
                  : 'bg-transparent text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text'
              } ${collapsed && !isMobile ? 'justify-center px-0' : ''}`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="p-2.5 border-t border-sidebar-border space-y-1">
        {vendor?.slug && (
          <a
            href={`/v/${vendor.slug}`}
            target="_blank"
            rel="noreferrer"
            title={collapsed && !isMobile ? t('vendor.viewStorefront') : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-bold text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text transition-colors ${
              collapsed && !isMobile ? 'justify-center px-0' : ''
            }`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">{t('vendor.viewStorefront')}</span>}
          </a>
        )}

        <button
          type="button"
          onClick={() => {
            if (isMobile) setMobileNavOpen(false);
            setSettingsOpen(true);
          }}
          title={collapsed && !isMobile ? t('vendor.settings') : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-bold text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text transition-colors cursor-pointer ${
            collapsed && !isMobile ? 'justify-center px-0' : ''
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">{t('vendor.settings')}</span>}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          title={collapsed && !isMobile ? t('vendor.logout') : undefined}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-bold text-sidebar-muted hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer ${
            collapsed && !isMobile ? 'justify-center px-0' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">{t('vendor.logout')}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex bg-background text-text-primary">
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-sidebar-border sticky top-0 h-dvh transition-all duration-150 print:hidden ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {sidebarBody(false)}
      </aside>

      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex print:hidden">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/60"
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full border-r border-sidebar-border shadow-elevated">
            {sidebarBody(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-surface border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-30 shadow-card print:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden w-9 h-9 rounded-md border border-border bg-surface-secondary text-text-primary inline-flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label="Toggle sidebar width"
              className="hidden lg:inline-flex w-9 h-9 rounded-md border border-border bg-surface-secondary text-text-primary items-center justify-center cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-text-muted hidden sm:block">
                {vendor?.stallName || BRAND.partnerName}
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-text-primary truncate leading-tight">
                {currentNav.label}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden sm:inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-pill border text-[11px] font-bold uppercase tracking-wider ${
                connected
                  ? 'bg-success-soft text-success border-success/40'
                  : 'bg-warning-soft text-warning border-warning/40'
              }`}
              title={connected ? t('order.live') : t('order.reconnecting')}
            >
              <Radio className="w-3 h-3" aria-hidden="true" />
              <span>{connected ? t('order.live') : t('order.reconnecting')}</span>
            </span>

            <button
              type="button"
              onClick={toggleOpen}
              className={`min-h-[36px] px-3.5 rounded-pill border text-xs font-bold transition-colors cursor-pointer ${
                vendor?.isOpen
                  ? 'bg-success-soft text-success border-success/40'
                  : 'bg-danger-soft text-danger border-danger/40'
              }`}
            >
              {vendor?.isOpen ? t('vendor.open') : t('vendor.closed')}
            </button>

            <button
              type="button"
              onClick={() => setTheme(theme === 'night' ? 'day' : 'night')}
              aria-label={t('vendor.nightMode')}
              className="w-9 h-9 rounded-md border border-border bg-surface-secondary text-text-primary inline-flex items-center justify-center cursor-pointer"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <LangToggle vendorLang={vendor?.language} />

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t('vendor.settings')}
              className="w-9 h-9 rounded-md border border-border bg-surface-secondary text-text-primary inline-flex items-center justify-center cursor-pointer"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-content w-full mx-auto space-y-4">
          {ringingIds.size > 0 && location.pathname !== '/dashboard' && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-md bg-brand text-text-on-brand border border-brand-strong shadow-elevated new-order-pulse print:hidden">
              <Link
                to="/dashboard"
                className="font-extrabold text-xs sm:text-sm uppercase tracking-wider underline-offset-2 hover:underline flex items-center gap-2"
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>
                  {latestAlertOrder?.tokenNumber
                    ? `New Order #${latestAlertOrder.tokenNumber} received`
                    : `${ringingIds.size} new order(s) waiting`}{' '}
                  — View Orders
                </span>
              </Link>
              <button
                type="button"
                onClick={stopRinging}
                className="min-h-[36px] px-3 rounded-md bg-white/20 hover:bg-white/30 text-white font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <VolumeX className="w-4 h-4" />
                <span>Stop</span>
              </button>
            </div>
          )}

          {soundEnabled && !audioUnlocked && location.pathname !== '/dashboard' && (
            <button
              type="button"
              onClick={enableSound}
              className="w-full min-h-[40px] px-4 py-2 rounded-md bg-warning-soft text-warning border border-warning font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer print:hidden"
            >
              <Bell className="w-4 h-4" />
              <span>{t('vendor.soundBanner')}</span>
            </button>
          )}

          <Outlet />
        </main>
      </div>

      <VendorSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={(msg) => setToast(msg)}
      />

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
