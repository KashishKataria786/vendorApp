import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SignUp } from '@clerk/react';
import { ArrowLeft } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { DEFAULT_CUSTOM_THEME, resetCustomTheme } from '../../lib/themes.js';
import { useAuthStore } from '../../store/authStore.js';
import { usePrefsStore } from '../../store/prefsStore.js';
import { BRAND } from '../../config/brand.js';
import { useT } from '../../i18n/index.js';
import { Button } from '../../components/ui/Button.jsx';
import { LangToggle } from '../../components/LangToggle.jsx';
import { BrandMark } from '../../components/BrandMark.jsx';

export default function RegisterPage({ clerkEnabled = false }) {
  const { t } = useT();
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const { setLanguage, setCustomTheme } = usePrefsStore();

  useEffect(() => {
    resetCustomTheme();
  }, []);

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
      setCustomTheme(DEFAULT_CUSTOM_THEME);
      navigate('/dashboard/menu', { replace: true });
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
          <SignUp
            routing="path"
            path="/register"
            signInUrl="/login"
            fallbackRedirectUrl="/onboarding"
          />
        ) : (
        <div className="w-full max-w-md bg-surface border border-border-strong rounded-card p-6 space-y-5">
          <div className="border-b border-divider pb-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-strong">
              New Stall Onboarding
            </p>
            <h1 className="font-display text-2xl font-extrabold text-text-primary mt-1">
              {t('auth.registerTitle')}
            </h1>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-md bg-danger-soft text-danger border border-danger text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-stall" className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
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
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-owner" className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                {t('auth.ownerName')}
              </label>
              <input
                id="reg-owner"
                type="text"
                required
                maxLength={40}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-phone" className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                {t('auth.phone')}
              </label>
              <input
                id="reg-phone"
                type="tel"
                inputMode="numeric"
                required
                pattern="[6-9][0-9]{9}"
                placeholder="9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                {t('auth.password')}
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-text-secondary mb-1.5">
                {t('auth.language')}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'en', label: 'English' },
                  { id: 'hi', label: 'हिन्दी' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLangChoice(opt.id)}
                    className={`min-h-[44px] px-3 rounded-md border text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                      language === opt.id
                        ? 'bg-brand-soft text-brand-strong border-brand-strong'
                        : 'bg-surface text-text-secondary border-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" fullWidth size="lg" loading={loading}>
              {loading ? 'Creating stall...' : t('auth.registerBtn')}
            </Button>
          </form>

          <p className="text-xs text-text-secondary text-center pt-2 border-t border-divider">
            {t('auth.hasAccount')}{' '}
            <Link to="/login" className="font-bold text-brand-strong hover:underline">
              {t('auth.goLogin')}
            </Link>
          </p>
        </div>
        )}
      </main>
    </div>
  );
}
