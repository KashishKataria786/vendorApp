import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SignIn } from '@clerk/react';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { resetCustomTheme } from '../../lib/themes.js';
import { useAuthStore } from '../../store/authStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { BRAND } from '../../config/brand.js';
import { useT } from '../../i18n/index.js';
import { Button } from '../../components/ui/Button.jsx';
import { LangToggle } from '../../components/LangToggle.jsx';
import { BrandMark } from '../../components/BrandMark.jsx';

export default function LoginPage({ clerkEnabled = false }) {
  const { t } = useT();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const { setLanguage, setCustomTheme } = usePrefsStore();

  useEffect(() => {
    resetCustomTheme();
  }, []);

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: { phone: phone.trim(), password },
      });
      setAuth(data.token, data.vendor);
      if (data.vendor?.language) setLanguage(data.vendor.language);
      if (data.vendor) {
        setCustomTheme({
          themePrimary: data.vendor.themePrimary,
          themeSurface: data.vendor.themeSurface,
          themeInk: data.vendor.themeInk,
          themeSidebar: data.vendor.themeSidebar,
          customerLayout: data.vendor.customerLayout,
          cardRadius: data.vendor.cardRadius,
        });
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <header className="bg-surface border-b border-border px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="w-9 h-9 rounded-md border border-border bg-surface-secondary inline-flex items-center justify-center text-text-secondary hover:text-text-primary"
            aria-label="Back to home"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark stallName={BRAND.name} logoType="icon" logoIcon="store" size="sm" />
            <span className="font-display text-lg font-bold text-text-primary">
              {BRAND.partnerName}
            </span>
          </Link>
        </div>
        <LangToggle />
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        {clerkEnabled ? (
          <SignIn
            routing="path"
            path="/login"
            signUpUrl="/register"
            fallbackRedirectUrl="/dashboard"
          />
        ) : (
        <div className="w-full max-w-md bg-surface border border-border-strong rounded-card p-6 space-y-5">
          <div className="border-b border-divider pb-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-strong">
              Vendor Console
            </p>
            <h1 className="font-display text-2xl font-extrabold text-text-primary mt-1">
              {t('auth.loginTitle')}
            </h1>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-md bg-danger-soft text-danger border border-danger text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-phone" className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                {t('auth.phone')}
              </label>
              <input
                id="login-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                required
                placeholder="9999999999"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                {t('auth.password')}
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <Button type="submit" fullWidth size="lg" loading={loading}>
              {loading ? 'Signing in...' : t('auth.loginBtn')}
            </Button>
          </form>

          <p className="text-xs text-text-secondary text-center pt-2 border-t border-divider">
            {t('auth.noAccount')}{' '}
            <Link to="/register" className="font-bold text-brand-strong hover:underline">
              {t('auth.goRegister')}
            </Link>
          </p>
        </div>
        )}
      </main>
    </div>
  );
}
