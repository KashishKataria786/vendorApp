import { useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ClipboardList, UtensilsCrossed, BarChart2, QrCode, LogOut, Moon, Sun } from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { apiFetch } from '../../lib/api.js';
import { useT } from '../../i18n/index.js';
import { LangToggle } from '../../components/LangToggle.jsx';

export default function VendorLayout() {
  const { token, vendor, setVendor, logout } = useAuthStore();
  const { theme, setTheme } = usePrefsStore();
  const { t } = useT(vendor?.language);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      navigate('/login', { replace: true });
      return;
    }
    apiFetch('/api/vendor/me', { auth: true })
      .then((res) => setVendor(res.vendor))
      .catch(() => {});
  }, [token, navigate, setVendor]);

  if (!token) return null;

  const navItems = [
    { to: '/dashboard', end: true, icon: ClipboardList, label: t('vendor.tabOrders') },
    { to: '/dashboard/menu', icon: UtensilsCrossed, label: t('vendor.tabMenu') },
    { to: '/dashboard/today', icon: BarChart2, label: t('vendor.tabToday') },
    { to: '/dashboard/qr', icon: QrCode, label: t('vendor.tabQr') },
  ];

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
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-dvh flex flex-col bg-chalk pb-20 md:pb-0">
      <header className="shutter-bg shutter-surface border-b-2 border-ink px-4 py-3 print:hidden">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-2xl text-signboard truncate">
              {vendor?.stallName || 'Nukkad Partner'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleOpen}
              className={`min-h-[40px] px-3 rounded-pill border-2 border-ink text-sm font-bold cursor-pointer ${
                vendor?.isOpen ? 'bg-pudina text-white' : 'bg-paper text-ink'
              }`}
            >
              {vendor?.isOpen ? t('vendor.open') : t('vendor.closed')}
            </button>

            <button
              type="button"
              onClick={() => setTheme(theme === 'night' ? 'day' : 'night')}
              aria-label={t('vendor.nightMode')}
              className="w-10 h-10 rounded-pill border border-white/40 text-white inline-flex items-center justify-center cursor-pointer"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <LangToggle vendorLang={vendor?.language} onBlue />

            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('vendor.logout')}
              className="w-10 h-10 rounded-pill border border-white/40 text-white inline-flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        <nav className="hidden md:flex max-w-5xl mx-auto mt-3 gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 px-4 py-2 rounded-btn text-sm font-bold border-2 transition-colors ${
                  isActive
                    ? 'bg-signboard text-ink border-ink'
                    : 'bg-shutter-strong/40 text-white border-transparent hover:border-white/40'
                }`
              }
            >
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto p-4">
        <Outlet />
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-paper border-t-2 border-ink grid grid-cols-4 print:hidden">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center min-h-[56px] py-1.5 text-xs font-bold ${
                isActive ? 'bg-shutter-soft text-shutter-strong' : 'text-muted'
              }`
            }
          >
            <item.icon className="w-5 h-5 mb-0.5" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
