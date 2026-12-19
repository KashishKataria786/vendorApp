import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Clock,
  Menu,
  Moon,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Store,
  Sun,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { formatRupees } from '../lib/money.js';
import { resetCustomTheme } from '../lib/themes.js';
import { BRAND } from '../config/brand.js';
import { useAuthStore } from '../store/authStore.js';
import { usePrefsStore } from '../store/prefsStore.js';
import { useT } from '../i18n/index.js';
import { BrandMark } from '../components/BrandMark.jsx';
import { LangToggle } from '../components/LangToggle.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Spinner } from '../components/ui/Spinner.jsx';

const FOOD_CATEGORIES = [
  { id: 'ALL', label: 'All Stalls', emoji: '🍽️' },
  { id: 'Chai', label: 'Masala Chai', emoji: '☕' },
  { id: 'Snacks', label: 'Hot Snacks', emoji: '🥟' },
  { id: 'Cold drinks', label: 'Cold Drinks', emoji: '🧋' },
];

const FAQ_ITEMS = [
  {
    q: 'Do customers need to install an app or create an account?',
    a: 'No. Scanning the counter QR opens the menu immediately in any mobile browser. Customers add items, choose Cash or UPI, and receive a live token number in under 30 seconds.',
  },
  {
    q: 'Can vendors customize their customer menu theme and upload food photos?',
    a: 'Yes. Inside Stall Settings and Menu Manager, vendors can upload their main logo, cover banner, and menu item photos via Cloudinary, and customize their panel colors, layout, and corner rounding.',
  },
  {
    q: 'How do UPI payments work?',
    a: 'Once a vendor adds their UPI ID, customers get a one-tap UPI payment button prefilled with their exact bill total. The vendor confirms receipt with a single tap on the order card.',
  },
  {
    q: 'What happens when a dish sells out?',
    a: 'Flipping the availability switch in Menu Manager marks it Sold out in real time and automatically removes unavailable items before checkout.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const { theme, setTheme } = usePrefsStore();
  const { lang } = useT();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    resetCustomTheme();
  }, []);

  const { data: stallsData, isLoading: stallsLoading } = useQuery({
    queryKey: ['public-vendors-directory'],
    queryFn: () => apiFetch('/api/public/vendors'),
  });

  const stalls = stallsData?.vendors || [];

  const filteredStalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stalls.filter((stall) => {
      const catMatch =
        selectedCategory === 'ALL' ||
        (stall.categories || []).some(
          (c) => c.toLowerCase() === selectedCategory.toLowerCase()
        );
      if (!catMatch) return false;
      if (!q) return true;
      const inName = stall.stallName.toLowerCase().includes(q);
      const inSlug = stall.slug.toLowerCase().includes(q);
      const inItems = (stall.sampleItems || []).some((i) =>
        i.name.toLowerCase().includes(q)
      );
      return inName || inSlug || inItems;
    });
  }, [stalls, selectedCategory, searchQuery]);

  function handleQuickSearch(e) {
    e.preventDefault();
    const cleaned = searchQuery.trim().toLowerCase().replace(/^\/?v\//, '');
    if (!cleaned) return;
    const exactMatch = stalls.find((s) => s.slug === cleaned);
    if (exactMatch) {
      navigate(`/v/${exactMatch.slug}`);
      return;
    }
    document.getElementById('stalls')?.scrollIntoView({ behavior: 'smooth' });
  }

  return (
    <div className="min-h-dvh flex flex-col bg-background text-text-primary">
      {/* Swiggy-Style Top Header */}
      <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur border-b border-border shadow-card">
        <div className="max-w-content mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <BrandMark stallName={BRAND.name} logoType="icon" logoIcon="store" size="md" />
              <div>
                <span className="font-display text-xl font-extrabold tracking-tight block leading-none text-text-primary">
                  {BRAND.name}
                </span>
                <span className="text-[11px] font-semibold text-brand-strong">
                  {lang === 'hi' ? 'स्ट्रीट फ़ूड ऑर्डरिंग' : 'Scan • Order • Enjoy'}
                </span>
              </div>
            </Link>

            <form onSubmit={handleQuickSearch} className="hidden lg:flex items-center relative w-80">
              <Search className="w-4 h-4 text-text-muted absolute left-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stalls, chai, samosa..."
                className="w-full min-h-[40px] pl-9 pr-3 rounded-md border border-border bg-background text-sm text-text-primary focus:border-brand outline-none"
              />
            </form>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-text-secondary">
            <a href="#stalls" className="hover:text-brand-strong transition-colors">
              Explore Stalls
            </a>
            <a href="#partner" className="hover:text-brand-strong transition-colors">
              For Vendors
            </a>
            <a href="#faq" className="hover:text-brand-strong transition-colors">
              Help
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme(theme === 'night' ? 'day' : 'night')}
              aria-label="Toggle color mode"
              className="w-9 h-9 rounded-md border border-border bg-surface-secondary text-text-primary inline-flex items-center justify-center cursor-pointer"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <LangToggle />
            {token ? (
              <Link to="/dashboard">
                <Button size="sm">
                  Vendor Console <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="secondary" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Partner With Us</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label="Toggle navigation"
            className="md:hidden w-10 h-10 rounded-md border border-border bg-surface-secondary inline-flex items-center justify-center cursor-pointer"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileNavOpen && (
          <div className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-3">
            <form onSubmit={handleQuickSearch} className="relative">
              <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stalls or items..."
                className="w-full min-h-[42px] pl-9 pr-3 rounded-md border border-border bg-background text-sm"
              />
            </form>
            <div className="flex items-center justify-between">
              <LangToggle />
              <button
                type="button"
                onClick={() => setTheme(theme === 'night' ? 'day' : 'night')}
                className="px-3 py-1.5 rounded-md border border-border text-xs font-bold inline-flex items-center gap-1.5"
              >
                {theme === 'night' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{theme === 'night' ? 'Day' : 'Night'}</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {token ? (
                <Link to="/dashboard" className="col-span-2">
                  <Button fullWidth>Go to Vendor Console</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="secondary" fullWidth>
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button fullWidth>Open Stall</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Swiggy-Style Off-Black + Orange Hero Banner */}
        <section className="bg-sidebar-bg text-sidebar-text border-b border-border overflow-hidden">
          <div className="max-w-content mx-auto px-4 sm:px-6 py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-pill bg-brand text-text-on-brand text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'गर्म चाय, गरमा-गरम स्नैक्स — बिना लाइन!' : 'Fresh street food, zero queue'}</span>
              </span>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.08] text-white">
                {lang === 'hi'
                  ? 'अपने पसंदीदा नुक्कड़ से तुरंत ऑर्डर करें।'
                  : 'Order hot chai & street bites straight from the stall.'}
              </h1>

              <p className="text-base sm:text-lg text-sidebar-muted max-w-[52ch]">
                {lang === 'hi'
                  ? 'QR स्कैन करें, फ़ोटो के साथ मेनू देखें, UPI या कैश से पेमेंट करें और लाइव टोकन पाएं।'
                  : 'Browse visual menus with photos, customize your cart, pay via Cash or UPI, and watch your live token turn Ready.'}
              </p>

              <form onSubmit={handleQuickSearch} className="flex flex-col sm:flex-row gap-2.5 max-w-xl">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Enter stall code (sharma-ji-chai) or search food..."
                    className="w-full min-h-[50px] pl-10 pr-4 rounded-md bg-white text-[#1C1917] placeholder:text-[#78716C] text-sm font-medium outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>
                <Link to="/v/sharma-ji-chai" className="shrink-0">
                  <Button size="lg" fullWidth>
                    <span>Try Demo Stall</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </form>

              <div className="flex flex-wrap items-center gap-4 text-xs text-sidebar-muted pt-1">
                <span>
                  Demo vendor: <strong className="text-white font-mono">9999999999</strong> /{' '}
                  <strong className="text-white font-mono">demo1234</strong>
                </span>
                <Link to="/login" className="text-brand font-bold hover:underline">
                  Open Vendor Console →
                </Link>
              </div>
            </div>

            {/* Visual App Showcase Card */}
            <div className="lg:col-span-5">
              <div className="bg-surface text-text-primary rounded-lg shadow-elevated overflow-hidden border border-border">
                <div className="relative h-44 bg-brand-soft overflow-hidden">
                  <img
                    src="https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=900&q=80"
                    alt="Hot crispy samosas and masala chai"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-pill bg-brand text-[10px] font-bold mb-1">
                        LIVE DEMO STALL
                      </span>
                      <p className="font-display text-xl font-extrabold">Sharma Ji Chai</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-pill bg-success text-white text-xs font-bold">
                      Open Now
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-text-secondary">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-brand" /> ~4 min prep
                    </span>
                    <span>Cash & UPI accepted</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-2.5 rounded-md bg-background border border-border flex items-center justify-between">
                      <span className="text-xs font-bold">☕ Masala chai</span>
                      <span className="text-xs font-extrabold text-brand-strong">₹15</span>
                    </div>
                    <div className="p-2.5 rounded-md bg-background border border-border flex items-center justify-between">
                      <span className="text-xs font-bold">🥟 Samosa (2 pc)</span>
                      <span className="text-xs font-extrabold text-brand-strong">₹30</span>
                    </div>
                  </div>
                  <Link to="/v/sharma-ji-chai" className="block">
                    <Button fullWidth>
                      Order from Sharma Ji Chai <ArrowRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* "What's on your mind?" Category Strip */}
        <section className="max-w-content mx-auto px-4 sm:px-6 pt-10 pb-4">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2 className="font-display text-2xl font-extrabold text-text-primary">
              What’s on your mind?
            </h2>
            {selectedCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className="text-xs font-bold text-brand-strong hover:underline cursor-pointer"
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {FOOD_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`p-3.5 rounded-card border flex items-center gap-3 transition-all cursor-pointer text-left ${
                    active
                      ? 'bg-brand text-text-on-brand border-brand shadow-card'
                      : 'bg-surface border-border hover:border-brand/50 text-text-primary'
                  }`}
                >
                  <span
                    className={`w-11 h-11 rounded-lg flex items-center justify-center text-2xl shrink-0 ${
                      active ? 'bg-white/20' : 'bg-brand-soft'
                    }`}
                  >
                    {cat.emoji}
                  </span>
                  <span className="font-display font-bold text-sm">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Swiggy-Style Stalls Directory Grid */}
        <section id="stalls" className="max-w-content mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-strong">
                Live Stalls Directory
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-text-primary mt-0.5">
                Top stalls ready for your order
              </h2>
            </div>
            <span className="text-xs font-semibold text-text-secondary">
              Showing {filteredStalls.length} stall{filteredStalls.length === 1 ? '' : 's'}
            </span>
          </div>

          {stallsLoading ? (
            <div className="bg-surface border border-border rounded-card p-12 flex flex-col items-center justify-center gap-3">
              <Spinner size="lg" />
              <p className="text-xs font-bold uppercase tracking-wider text-text-muted">
                Loading stalls...
              </p>
            </div>
          ) : filteredStalls.length === 0 ? (
            <div className="bg-surface border border-border rounded-card p-8 text-center space-y-3">
              <p className="font-bold text-text-primary">No matching stalls found</p>
              <p className="text-sm text-text-secondary">
                Try clearing your search or register a new stall to get started.
              </p>
              <div className="flex justify-center gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('ALL');
                  }}
                >
                  Show All Stalls
                </Button>
                <Link to="/register">
                  <Button>Open Your Stall</Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredStalls.map((stall) => (
                <Link
                  key={stall.slug}
                  to={`/v/${stall.slug}`}
                  className="group bg-surface border border-border hover:border-brand/60 rounded-card overflow-hidden shadow-card hover:shadow-elevated transition-all flex flex-col"
                >
                  {/* Cover Image Banner */}
                  <div className="relative h-44 bg-brand-soft overflow-hidden">
                    {stall.coverImage ? (
                      <img
                        src={stall.coverImage}
                        alt={stall.stallName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand/20 via-brand-soft to-surface-secondary flex items-center justify-center text-5xl">
                        {stall.sampleItems?.[0]?.emoji || '☕'}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                    <div className="absolute top-3 right-3">
                      <Badge tone={stall.isOpen ? 'ready' : 'cancelled'}>
                        {stall.isOpen ? 'Open Now' : 'Closed'}
                      </Badge>
                    </div>

                    <div className="absolute bottom-3 left-3 right-3 flex items-center gap-3">
                      <BrandMark
                        logoType={stall.logoType}
                        logoIcon={stall.logoIcon}
                        logoText={stall.logoText}
                        logoUrl={stall.logoUrl}
                        stallName={stall.stallName}
                        size="md"
                      />
                      <div className="min-w-0 text-white">
                        <h3 className="font-display text-lg font-extrabold truncate leading-tight">
                          {stall.stallName}
                        </h3>
                        <p className="text-xs text-white/80 truncate">
                          {stall.categories?.slice(0, 3).join(' • ') || 'Fresh Street Food'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    {stall.tagline && (
                      <p className="text-xs text-text-secondary line-clamp-2">{stall.tagline}</p>
                    )}

                    {stall.sampleItems?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {stall.sampleItems.map((it) => (
                          <span
                            key={it.name}
                            className="px-2 py-1 rounded-md bg-background border border-border text-[11px] font-semibold text-text-primary"
                          >
                            {it.emoji} {it.name} • {formatRupees(it.price)}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2.5 border-t border-divider flex items-center justify-between text-xs font-bold">
                      <span className="text-text-muted">
                        {stall.upiId ? 'Cash & UPI' : 'Cash'} • {stall.itemCount || 0} items
                      </span>
                      <span className="text-brand-strong inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                        Order Now <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Partner With Nukkad (Vendor Section) */}
        <section id="partner" className="border-y border-border bg-surface py-12 lg:py-16">
          <div className="max-w-content mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 bg-sidebar-bg text-sidebar-text rounded-lg p-6 sm:p-8">
              <div className="space-y-3 max-w-xl">
                <span className="inline-block px-3 py-1 rounded-pill bg-brand text-text-on-brand text-xs font-bold">
                  Nukkad Partner Console
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                  Design your own digital storefront & manage orders live
                </h2>
                <p className="text-sm text-sidebar-muted leading-relaxed">
                  Upload dish photos and your main logo via Cloudinary, customize your customer panel colors & card layout, print your stall QR poster, and track daily revenue.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <Link to="/register">
                  <Button size="lg">
                    <Store className="w-4 h-4" />
                    <span>Create Free Stall</span>
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="secondary" size="lg">
                    Vendor Sign in
                  </Button>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  icon: QrCode,
                  title: '1. Brand & Upload Menu',
                  desc: 'Upload your main logo, cover banner, and menu photos via Cloudinary. Customize your storefront colors and layout.',
                },
                {
                  icon: Smartphone,
                  title: '2. Customers Scan & Order',
                  desc: 'No app install or login needed. Visual menu cards, instant cart sync, Cash or UPI deep links, and live token numbers.',
                },
                {
                  icon: BarChart3,
                  title: '3. Live Kitchen Alerts & Stats',
                  desc: 'Sound alerts ring until acknowledged. Track New, Preparing, and Ready tickets plus daily revenue & hourly demand.',
                },
              ].map((step) => (
                <div key={step.title} className="bg-background border border-border rounded-card p-5 space-y-2.5">
                  <div className="w-10 h-10 rounded-md bg-brand-soft text-brand-strong flex items-center justify-center">
                    <step.icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-text-primary">{step.title}</h3>
                  <p className="text-sm text-text-secondary leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing & FAQ */}
        <section id="faq" className="max-w-content mx-auto px-4 sm:px-6 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5">
            <div className="bg-surface border border-border rounded-card shadow-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-pill bg-brand-soft text-brand-strong text-xs font-bold">
                  Zero Commission
                </span>
                <ShieldCheck className="w-5 h-5 text-brand-strong" />
              </div>
              <h2 className="font-display text-3xl font-extrabold">₹0 / month</h2>
              <p className="text-sm text-text-secondary">
                Keep 100% of every order. Direct Cash and peer-to-peer UPI straight to your account.
              </p>
              <Link to="/register" className="block pt-2">
                <Button fullWidth size="lg">
                  Start Your Stall Free
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-2xl font-extrabold mb-3">Frequently Asked Questions</h2>
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="bg-surface border border-border rounded-card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 font-semibold text-sm text-text-primary cursor-pointer"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 shrink-0 text-text-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0 text-text-muted" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 text-sm text-text-secondary border-t border-divider">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Off-Black Footer */}
      <footer className="bg-sidebar-bg text-sidebar-text border-t border-sidebar-border py-8 px-4 sm:px-6">
        <div className="max-w-content mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandMark stallName={BRAND.name} logoType="icon" logoIcon="store" size="sm" />
            <div>
              <p className="font-display text-sm font-bold">{BRAND.name}</p>
              <p className="text-xs text-sidebar-muted">Fresh Street Food • Live Token Ordering</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-sidebar-muted">
            <Link to="/v/sharma-ji-chai" className="hover:text-white">
              Demo Stall
            </Link>
            <Link to="/login" className="hover:text-white">
              Vendor Sign in
            </Link>
            <Link to="/register" className="hover:text-white">
              Partner With Us
            </Link>
            <Link to="/dashboard" className="hover:text-white">
              Dashboard
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
