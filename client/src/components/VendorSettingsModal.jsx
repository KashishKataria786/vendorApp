import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, LayoutGrid, List, Moon, Palette, RotateCcw, Store, Sun } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { applyCustomTheme, DEFAULT_CUSTOM_THEME, LOGO_ICONS } from '../lib/themes.js';
import { useAuthStore } from '../store/authStore.js';
import { usePrefsStore } from '../store/prefsStore.js';
import { useT } from '../i18n/index.js';
import { Sheet } from './ui/Sheet.jsx';
import { Button } from './ui/Button.jsx';
import { Switch } from './ui/Switch.jsx';
import { BrandMark } from './BrandMark.jsx';
import { ImageUploadField } from './ImageUploadField.jsx';

export function VendorSettingsModal({ open, onClose, onSaved }) {
  const { vendor, setVendor } = useAuthStore();
  const { theme, setTheme, setCustomTheme, setLanguage } = usePrefsStore();
  const { t } = useT(vendor?.language);
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('profile');
  const [stallName, setStallName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [tagline, setTagline] = useState('');
  const [upiId, setUpiId] = useState('');
  const [language, setLangChoice] = useState('hi');
  const [isOpen, setIsOpen] = useState(true);
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [openDays, setOpenDays] = useState([0, 1, 2, 3, 4, 5, 6]);
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('21:00');

  const [themePrimary, setThemePrimary] = useState(DEFAULT_CUSTOM_THEME.themePrimary);
  const [themeSurface, setThemeSurface] = useState(DEFAULT_CUSTOM_THEME.themeSurface);
  const [themeInk, setThemeInk] = useState(DEFAULT_CUSTOM_THEME.themeInk);
  const [themeSidebar, setThemeSidebar] = useState(DEFAULT_CUSTOM_THEME.themeSidebar);
  const [customerLayout, setCustomerLayout] = useState('grid');
  const [cardRadius, setCardRadius] = useState('soft');
  const [heroBannerUrl, setHeroBannerUrl] = useState('');

  const [logoType, setLogoType] = useState('monogram');
  const [logoIcon, setLogoIcon] = useState('store');
  const [logoText, setLogoText] = useState('');
  const [logoUrl, setLogoUrl] = useState('');

  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open || !vendor) return;
    setError('');
    setStallName(vendor.stallName || '');
    setOwnerName(vendor.ownerName || '');
    setTagline(vendor.tagline || '');
    setUpiId(vendor.upiId || '');
    setLangChoice(vendor.language || 'hi');
    setIsOpen(Boolean(vendor.isOpen));
    setScheduleEnabled(Boolean(vendor.scheduleEnabled));
    setOpenDays(
      Array.isArray(vendor.openDays) ? vendor.openDays : [0, 1, 2, 3, 4, 5, 6]
    );
    setOpenTime(vendor.openTime || '09:00');
    setCloseTime(vendor.closeTime || '21:00');
    setThemePrimary(vendor.themePrimary || DEFAULT_CUSTOM_THEME.themePrimary);
    setThemeSurface(vendor.themeSurface || DEFAULT_CUSTOM_THEME.themeSurface);
    setThemeInk(vendor.themeInk || DEFAULT_CUSTOM_THEME.themeInk);
    setThemeSidebar(vendor.themeSidebar || DEFAULT_CUSTOM_THEME.themeSidebar);
    setCustomerLayout(vendor.customerLayout || 'grid');
    setCardRadius(vendor.cardRadius || 'soft');
    setHeroBannerUrl(vendor.heroBannerUrl || '');
    setLogoType(vendor.logoType || 'monogram');
    setLogoIcon(vendor.logoIcon || 'store');
    setLogoText(vendor.logoText || '');
    setLogoUrl(vendor.logoUrl || '');
  }, [open, vendor]);

  function previewCustomTheme(overrides = {}) {
    const next = {
      themePrimary,
      themeSurface,
      themeInk,
      themeSidebar,
      customerLayout,
      cardRadius,
      ...overrides,
    };
    applyCustomTheme(next);
  }

  const mutation = useMutation({
    mutationFn: (payload) =>
      apiFetch('/api/vendor/me', {
        method: 'PATCH',
        auth: true,
        body: payload,
      }),
    onSuccess: (res) => {
      setVendor(res.vendor);
      setCustomTheme({
        themePrimary: res.vendor.themePrimary,
        themeSurface: res.vendor.themeSurface,
        themeInk: res.vendor.themeInk,
        themeSidebar: res.vendor.themeSidebar,
        customerLayout: res.vendor.customerLayout,
        cardRadius: res.vendor.cardRadius,
      });
      setLanguage(res.vendor.language || 'hi');
      queryClient.invalidateQueries({ queryKey: ['public-vendor', res.vendor.slug] });
      queryClient.invalidateQueries({ queryKey: ['public-vendors-directory'] });
      onSaved?.(t('settings.saved'));
      onClose();
    },
    onError: (err) => {
      setError(err.message);
    },
  });

  function handleSave(e) {
    e.preventDefault();
    setError('');
    mutation.mutate({
      stallName: stallName.trim(),
      ownerName: ownerName.trim(),
      tagline: tagline.trim(),
      upiId: upiId.trim(),
      language,
      isOpen,
      scheduleEnabled,
      openDays,
      openTime,
      closeTime,
      themePrimary,
      themeSurface,
      themeInk,
      themeSidebar,
      customerLayout,
      cardRadius,
      heroBannerUrl: heroBannerUrl.trim(),
      logoType,
      logoIcon,
      logoText: logoText.trim().toUpperCase(),
      logoUrl: logoUrl.trim(),
    });
  }

  function handleResetDefaultTheme() {
    setThemePrimary(DEFAULT_CUSTOM_THEME.themePrimary);
    setThemeSurface(DEFAULT_CUSTOM_THEME.themeSurface);
    setThemeInk(DEFAULT_CUSTOM_THEME.themeInk);
    setThemeSidebar(DEFAULT_CUSTOM_THEME.themeSidebar);
    setCustomerLayout(DEFAULT_CUSTOM_THEME.customerLayout);
    setCardRadius(DEFAULT_CUSTOM_THEME.cardRadius);
    applyCustomTheme(DEFAULT_CUSTOM_THEME);
  }

  function handleCopyLink() {
    if (!vendor?.slug) return;
    const url = `${window.location.origin}/v/${vendor.slug}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleClose() {
    if (vendor) {
      applyCustomTheme(vendor);
    }
    onClose();
  }

  const tabs = [
    { id: 'profile', label: t('settings.tabProfile'), icon: Store },
    { id: 'theme', label: 'Panel & Theme', icon: Palette },
    { id: 'logo', label: 'Main Logo', icon: Store },
  ];

  const colorFields = [
    {
      id: 'c-primary',
      label: 'Primary / Accent',
      value: themePrimary,
      onChange: (val) => {
        setThemePrimary(val);
        previewCustomTheme({ themePrimary: val });
      },
    },
    {
      id: 'c-surface',
      label: 'Cream / Background',
      value: themeSurface,
      onChange: (val) => {
        setThemeSurface(val);
        previewCustomTheme({ themeSurface: val });
      },
    },
    {
      id: 'c-ink',
      label: 'Off-Black / Text',
      value: themeInk,
      onChange: (val) => {
        setThemeInk(val);
        previewCustomTheme({ themeInk: val });
      },
    },
    {
      id: 'c-sidebar',
      label: 'Sidebar / Header',
      value: themeSidebar,
      onChange: (val) => {
        setThemeSidebar(val);
        previewCustomTheme({ themeSidebar: val });
      },
    },
  ];

  return (
    <Sheet open={open} onClose={handleClose} title={t('settings.title')} maxWidth="sm:max-w-2xl">
      <form onSubmit={handleSave} className="space-y-5">
        <div className="grid grid-cols-3 gap-1.5 bg-surface-secondary p-1 rounded-md border border-border">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] px-2 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-brand text-text-on-brand shadow-card'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {error && (
          <div role="alert" className="p-3 rounded-md bg-danger-soft text-danger border border-danger/30 text-xs font-semibold">
            {error}
          </div>
        )}

        {tab === 'profile' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="set-stall" className="block text-xs font-bold text-text-secondary mb-1.5">
                  {t('auth.stallName')}
                </label>
                <input
                  id="set-stall"
                  type="text"
                  required
                  minLength={2}
                  maxLength={40}
                  value={stallName}
                  onChange={(e) => setStallName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
                />
              </div>
              <div>
                <label htmlFor="set-owner" className="block text-xs font-bold text-text-secondary mb-1.5">
                  {t('auth.ownerName')}
                </label>
                <input
                  id="set-owner"
                  type="text"
                  required
                  maxLength={40}
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="set-tagline" className="block text-xs font-bold text-text-secondary mb-1.5">
                Storefront Tagline (shown on customer panel)
              </label>
              <input
                id="set-tagline"
                type="text"
                maxLength={80}
                placeholder="Fresh kulhad masala chai, crisp samosas & quick bites"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-upi" className="block text-xs font-bold text-text-secondary mb-1.5">
                {t('settings.upiLabel')}
              </label>
              <input
                id="set-upi"
                type="text"
                placeholder="name@upi"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 border border-border rounded-card bg-background flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-text-muted">Storefront</p>
                  <p className="text-sm font-semibold text-text-primary">
                    {isOpen ? t('vendor.open') : t('vendor.closed')}
                  </p>
                </div>
                <Switch checked={isOpen} onChange={setIsOpen} label="" />
              </div>

              <div className="p-3 border border-border rounded-card bg-background flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-text-muted">{t('auth.language')}</span>
                <div className="inline-flex border border-border rounded-md overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setLangChoice('en')}
                    className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      language === 'en' ? 'bg-brand text-text-on-brand' : 'bg-surface text-text-secondary'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLangChoice('hi')}
                    className={`px-3 py-1.5 text-xs font-bold border-l border-border cursor-pointer ${
                      language === 'hi' ? 'bg-brand text-text-on-brand' : 'bg-surface text-text-secondary'
                    }`}
                  >
                    हिं
                  </button>
                </div>
              </div>
            </div>

            <div className="p-3.5 border border-border rounded-card bg-background space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-text-primary">Schedule opening hours</p>
                  <p className="text-[11px] text-text-secondary">
                    Automatically opens and closes at the scheduled times (IST). Closing manually overrides until the next scheduled opening.
                  </p>
                </div>
                <Switch
                  checked={scheduleEnabled}
                  onChange={setScheduleEnabled}
                  label=""
                />
              </div>

              {scheduleEnabled && (
                <div className="space-y-3 pt-2 border-t border-divider">
                  <div>
                    <p className="text-[11px] font-bold text-text-secondary mb-1.5">Open days</p>
                    <div className="flex flex-wrap gap-1.5">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dayLabel, idx) => {
                        const active = openDays.includes(idx);
                        return (
                          <button
                            key={dayLabel}
                            type="button"
                            onClick={() =>
                              setOpenDays((prev) =>
                                prev.includes(idx)
                                  ? prev.filter((d) => d !== idx)
                                  : [...prev, idx].sort((a, b) => a - b)
                              )
                            }
                            className={`px-2.5 py-1.5 rounded-md border text-xs font-bold cursor-pointer transition-colors ${
                              active
                                ? 'bg-brand-soft border-brand text-brand-strong'
                                : 'bg-surface border-border text-text-secondary'
                            }`}
                          >
                            {dayLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="set-open-time" className="block text-[11px] font-bold text-text-secondary mb-1">
                        Opens at
                      </label>
                      <input
                        id="set-open-time"
                        type="time"
                        value={openTime}
                        onChange={(e) => setOpenTime(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-md border border-border bg-surface text-sm font-semibold text-text-primary focus:border-brand outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="set-close-time" className="block text-[11px] font-bold text-text-secondary mb-1">
                        Closes at
                      </label>
                      <input
                        id="set-close-time"
                        type="time"
                        value={closeTime}
                        onChange={(e) => setCloseTime(e.target.value)}
                        className="w-full min-h-[40px] px-3 rounded-md border border-border bg-surface text-sm font-semibold text-text-primary focus:border-brand outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-3 border border-border rounded-card bg-surface-secondary flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-text-muted">{t('settings.slugLabel')}</p>
                <p className="text-xs font-mono font-bold text-text-primary truncate">
                  /v/{vendor?.slug} • {vendor?.phone}
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={handleCopyLink}>
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy URL'}</span>
              </Button>
            </div>
          </div>
        )}

        {tab === 'theme' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-text-secondary">
                Customize your dashboard and customer panel colors, layout, and cover image.
              </p>
              <button
                type="button"
                onClick={handleResetDefaultTheme}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-border bg-surface text-xs font-bold text-text-secondary hover:text-text-primary cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
            </div>

            {/* Custom Hex Color Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {colorFields.map((field) => (
                <div key={field.id} className="p-3 rounded-card border border-border bg-background space-y-1.5">
                  <label htmlFor={field.id} className="block text-xs font-bold text-text-secondary">
                    {field.label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id={field.id}
                      type="color"
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                      className="w-10 h-9 rounded-sm border border-border bg-transparent cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={field.value}
                      maxLength={7}
                      onChange={(e) => field.onChange(e.target.value)}
                      className="flex-1 min-h-[36px] px-2.5 rounded-md border border-border bg-surface text-xs font-mono font-bold text-text-primary focus:border-brand outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Customer Panel Design Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-card border border-border bg-background space-y-2">
                <p className="text-xs font-bold text-text-secondary">Customer Menu Layout</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'grid', label: 'Image Grid', Icon: LayoutGrid },
                    { id: 'list', label: 'Compact List', Icon: List },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCustomerLayout(opt.id)}
                      className={`min-h-[40px] px-2.5 rounded-md border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                        customerLayout === opt.id
                          ? 'bg-brand-soft border-brand text-brand-strong'
                          : 'bg-surface border-border text-text-secondary'
                      }`}
                    >
                      <opt.Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-card border border-border bg-background space-y-2">
                <p className="text-xs font-bold text-text-secondary">Corner Rounding</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'sharp', label: 'Sharp' },
                    { id: 'soft', label: 'Rounded' },
                    { id: 'pill', label: 'Soft' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setCardRadius(opt.id);
                        previewCustomTheme({ cardRadius: opt.id });
                      }}
                      className={`min-h-[40px] px-2 rounded-md border text-xs font-bold cursor-pointer ${
                        cardRadius === opt.id
                          ? 'bg-brand-soft border-brand text-brand-strong'
                          : 'bg-surface border-border text-text-secondary'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <ImageUploadField
              label="Customer Storefront Cover Banner"
              value={heroBannerUrl}
              onChange={setHeroBannerUrl}
              folder="banners"
              aspect="banner"
            />

            <div className="p-3 border border-border rounded-card bg-background flex items-center justify-between">
              <div className="flex items-center gap-2">
                {theme === 'night' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                <span className="text-xs font-bold text-text-primary">{t('vendor.nightMode')}</span>
              </div>
              <Switch
                checked={theme === 'night'}
                onChange={(checked) => setTheme(checked ? 'night' : 'day')}
                label=""
              />
            </div>
          </div>
        )}

        {tab === 'logo' && (
          <div className="space-y-4">
            <div className="p-4 border border-border bg-background rounded-card flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <BrandMark
                  logoType={logoType}
                  logoIcon={logoIcon}
                  logoText={logoText}
                  logoUrl={logoUrl}
                  stallName={stallName || vendor?.stallName}
                  size="xl"
                />
                <div>
                  <p className="text-xs font-semibold text-text-muted">Main Dashboard & Customer Logo</p>
                  <p className="font-display text-lg font-bold text-text-primary mt-0.5">
                    {stallName || vendor?.stallName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLogoType('monogram');
                  setLogoIcon('store');
                  setLogoText('');
                  setLogoUrl('');
                }}
                className="px-3 py-1.5 border border-border rounded-md bg-surface text-xs font-bold text-text-secondary hover:text-text-primary inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div>
              <p className="text-xs font-bold text-text-secondary mb-2">{t('settings.logoStyle')}</p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'monogram', label: t('settings.logoMonogram') },
                  { id: 'icon', label: t('settings.logoIcon') },
                  { id: 'url', label: 'Image Upload' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLogoType(opt.id)}
                    className={`min-h-[40px] px-3 rounded-md border text-xs font-bold cursor-pointer ${
                      logoType === opt.id
                        ? 'bg-brand-soft border-brand text-brand-strong'
                        : 'bg-surface border-border text-text-secondary'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {logoType === 'monogram' && (
              <div>
                <label htmlFor="logo-monogram" className="block text-xs font-bold text-text-secondary mb-1.5">
                  Monogram Characters (max 3)
                </label>
                <input
                  id="logo-monogram"
                  type="text"
                  maxLength={3}
                  placeholder={(stallName || 'NK').slice(0, 2).toUpperCase()}
                  value={logoText}
                  onChange={(e) => setLogoText(e.target.value.toUpperCase())}
                  className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm font-mono font-bold uppercase text-text-primary focus:border-brand outline-none"
                />
              </div>
            )}

            {logoType === 'icon' && (
              <div className="grid grid-cols-4 gap-2">
                {LOGO_ICONS.map((entry) => {
                  const IconComp = entry.Icon;
                  const active = logoIcon === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setLogoIcon(entry.id)}
                      className={`p-3 rounded-card border flex flex-col items-center gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-brand-soft border-brand text-brand-strong'
                          : 'bg-surface border-border text-text-secondary hover:border-border-strong/40'
                      }`}
                    >
                      <IconComp className="w-5 h-5" />
                      <span className="text-xs font-semibold">{entry.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {logoType === 'url' && (
              <ImageUploadField
                label="Upload Main Logo"
                value={logoUrl}
                onChange={setLogoUrl}
                folder="logos"
                aspect="square"
              />
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-divider">
          <Button type="button" variant="secondary" onClick={handleClose}>
            {t('vendor.cancel')}
          </Button>
          <Button type="submit" loading={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : t('settings.save')}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
