import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api.js';
import { useAuthStore } from '../../store/authStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { BRAND } from '../../config/brand.js';
import { useT } from '../../i18n/index.js';
import { Button } from '../../components/ui/Button.jsx';
import { LangToggle } from '../../components/LangToggle.jsx';

export default function LoginPage() {
  const { t } = useT();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const setLanguage = usePrefsStore((s) => s.setLanguage);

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
      if (data.vendor?.language) {
        setLanguage(data.vendor.language);
      }
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-chalk">
      <header className="shutter-bg shutter-surface border-b-2 border-ink px-4 py-4">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <span className="font-display text-2xl text-signboard">{BRAND.partnerName}</span>
          <LangToggle onBlue />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-paper border-2 border-ink rounded-card p-6">
          <h1 className="font-display text-[26px] leading-[32px] mb-5">{t('auth.loginTitle')}</h1>

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-btn bg-mirchi-soft text-mirchi border border-mirchi/30 text-sm font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-phone" className="block text-sm font-semibold mb-1">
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
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-semibold mb-1">
                {t('auth.password')}
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>

            <Button type="submit" fullWidth size="lg" disabled={loading}>
              {t('auth.loginBtn')}
            </Button>
          </form>

          <p className="mt-5 text-sm text-muted text-center">
            {t('auth.noAccount')}{' '}
            <Link to="/register" className="font-bold text-shutter-strong underline">
              {t('auth.goRegister')}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
