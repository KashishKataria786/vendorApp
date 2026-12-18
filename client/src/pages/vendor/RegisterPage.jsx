import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api.js';
import { useAuthStore } from '../../store/authStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { BRAND } from '../../config/brand.js';
import { useT } from '../../i18n/index.js';
import { Button } from '../../components/ui/Button.jsx';
import { LangToggle } from '../../components/LangToggle.jsx';

export default function RegisterPage() {
  const { t } = useT();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const setLanguage = usePrefsStore((s) => s.setLanguage);

  const [stallName, setStallName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [language, setLangChoice] = useState('hi');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: {
          stallName: stallName.trim(),
          ownerName: ownerName.trim(),
          phone: phone.trim(),
          password,
          language,
        },
      });
      setAuth(data.token, data.vendor);
      setLanguage(language);
      navigate('/dashboard/menu', { replace: true });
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
          <h1 className="font-display text-[26px] leading-[32px] mb-5">{t('auth.registerTitle')}</h1>

          {error && (
            <div role="alert" className="mb-4 p-3 rounded-btn bg-mirchi-soft text-mirchi border border-mirchi/30 text-sm font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-stall" className="block text-sm font-semibold mb-1">
                {t('auth.stallName')}
              </label>
              <input
                id="reg-stall"
                type="text"
                required
                minLength={2}
                maxLength={40}
                placeholder="Sharma Ji Chai"
                value={stallName}
                onChange={(e) => setStallName(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-owner" className="block text-sm font-semibold mb-1">
                {t('auth.ownerName')}
              </label>
              <input
                id="reg-owner"
                type="text"
                required
                maxLength={40}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-sm font-semibold mb-1">
                {t('auth.phone')}
              </label>
              <input
                id="reg-phone"
                type="tel"
                inputMode="numeric"
                required
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-semibold mb-1">
                {t('auth.password')}
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold mb-1.5">{t('auth.language')}</span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setLangChoice('en')}
                  className={`min-h-[48px] rounded-btn border-2 font-bold cursor-pointer ${
                    language === 'en'
                      ? 'bg-shutter text-white border-ink shadow-hard'
                      : 'bg-paper text-ink border-line'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLangChoice('hi')}
                  className={`min-h-[48px] rounded-btn border-2 font-bold cursor-pointer ${
                    language === 'hi'
                      ? 'bg-shutter text-white border-ink shadow-hard'
                      : 'bg-paper text-ink border-line'
                  }`}
                >
                  हिन्दी
                </button>
              </div>
            </div>

            <Button type="submit" fullWidth size="lg" disabled={loading}>
              {t('auth.registerBtn')}
            </Button>
          </form>

          <p className="mt-5 text-sm text-muted text-center">
            {t('auth.hasAccount')}{' '}
            <Link to="/login" className="font-bold text-shutter-strong underline">
              {t('auth.goLogin')}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
