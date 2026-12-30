import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Banknote,
  Bell,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Lock,
  Radio,
  Search,
  ShoppingBag,
  Smartphone,
  Ticket,
  VolumeX,
  X,
} from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { applyCustomTheme } from '../../lib/themes.js';
import { useT } from '../../i18n/index.js';
import { useCustomerLive } from '../../context/CustomerLiveContext.jsx';
import {
  isValidCustomerName,
  isValidCustomerPhone,
  useCustomerStore,
} from '../../store/customerStore.js';
import {
  loadRecentOrder,
  loadRecentOrders,
  makeCartLineId,
  saveRecentOrder,
  useCartStore,
} from '../../store/cartStore.js';
import { ShutterHeader } from '../../components/ShutterHeader.jsx';
import { CustomerSidepanel } from '../../components/CustomerSidepanel.jsx';
import { Chip } from '../../components/ui/Chip.jsx';
import { PageLoader } from '../../components/ui/Spinner.jsx';
import { Sheet } from '../../components/ui/Sheet.jsx';
import { Stepper } from '../../components/ui/Stepper.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Badge } from '../../components/ui/Badge.jsx';
import { MenuItemRow } from '../../components/MenuItemRow.jsx';
import { CartBar } from '../../components/CartBar.jsx';
import { BrandMark } from '../../components/BrandMark.jsx';
import { DietMark } from '../../components/DietMark.jsx';
import { DishReviewsSheet } from '../../components/DishReviewsSheet.jsx';
import { SoundPicker } from '../../components/SoundPicker.jsx';

export default function MenuPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const {
    items: cartItems,
    initSlug,
    addItem,
    setQty,
    clearCart,
    syncWithMenu,
  } = useCartStore();

  const {
    connected: liveConnected,
    audioUnlocked,
    readyAlerts,
    latestStatuses,
    soundEnabled,
    soundEffect,
    connectPublic,
    watchShop,
    watchOrder,
    triggerReadyAlert,
    stopCustomerAlert,
    enableSound,
    toggleSound,
    selectSound,
  } = useCustomerLive();

  const savedCustomerName = useCustomerStore((s) => s.name);
  const savedCustomerPhone = useCustomerStore((s) => s.phone);
  const saveCustomerProfile = useCustomerStore((s) => s.saveProfile);
  const hasSavedProfile =
    isValidCustomerName(savedCustomerName) && isValidCustomerPhone(savedCustomerPhone);

  const [activeView, setActiveView] = useState('menu');
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [selectedCat, setSelectedCat] = useState('__ALL__');
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState('all');
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState(savedCustomerName);
  const [customerPhone, setCustomerPhone] = useState(savedCustomerPhone);
  const [editingProfile, setEditingProfile] = useState(!hasSavedProfile);
  const [profileError, setProfileError] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [orderError, setOrderError] = useState('');
  const [removedNotice, setRemovedNotice] = useState('');
  const [priceNotice, setPriceNotice] = useState('');
  const [reviewItem, setReviewItem] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [recentOrder, setRecentOrder] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    setCustomerName(savedCustomerName);
    setCustomerPhone(savedCustomerPhone);
    if (isValidCustomerName(savedCustomerName) && isValidCustomerPhone(savedCustomerPhone)) {
      setEditingProfile(false);
    }
  }, [savedCustomerName, savedCustomerPhone]);

  useEffect(() => {
    connectPublic();
    watchShop(slug);
    initSlug(slug);
    const latest = loadRecentOrder(slug);
    const list = loadRecentOrders(slug);
    setRecentOrder(latest);
    setRecentOrders(list);
    for (const ord of list) {
      if (ord?.publicId) {
        watchOrder(ord.publicId, { tokenNumber: ord.tokenNumber });
      }
    }
  }, [slug, initSlug, connectPublic, watchShop, watchOrder]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['public-vendor', slug],
    queryFn: () => apiFetch(`/api/public/vendors/${slug}`),
  });

  const vendor = data?.vendor;
  const menuItems = data?.items || [];
  const { t } = useT(vendor?.language);

  useEffect(() => {
    if (vendor) {
      applyCustomTheme(vendor);
    }
  }, [vendor]);

  useEffect(() => {
    if (!recentOrder?.publicId) return;
    apiFetch(`/api/public/orders/${recentOrder.publicId}`)
      .then((res) => {
        if (res?.order && !['done', 'cancelled'].includes(res.order.status)) {
          setRecentOrder(res.order);
          watchOrder(res.order.publicId, {
            tokenNumber: res.order.tokenNumber,
            stallName: res.order.stallName,
          });
          if (res.order.status === 'ready') {
            triggerReadyAlert({
              publicId: res.order.publicId,
              tokenNumber: res.order.tokenNumber,
              stallName: res.order.stallName,
            });
          }
        } else {
          setRecentOrder(null);
        }
      })
      .catch(() => {});
  }, [recentOrder?.publicId, watchOrder, triggerReadyAlert]);

  // Keep active recent order chip synced with live socket updates
  useEffect(() => {
    if (!recentOrder?.publicId) return;
    const live = latestStatuses[recentOrder.publicId];
    if (!live) return;
    if (['done', 'cancelled'].includes(live.status)) {
      setRecentOrder(null);
    } else if (live.status !== recentOrder.status) {
      setRecentOrder((prev) => (prev ? { ...prev, status: live.status, paymentStatus: live.paymentStatus } : prev));
    }
  }, [latestStatuses, recentOrder?.publicId, recentOrder?.status]);

  const categories = useMemo(() => {
    const seen = new Set();
    for (const it of menuItems) {
      seen.add(it.category || 'Menu');
    }
    return Array.from(seen);
  }, [menuItems]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return menuItems.filter((it) => {
      if (selectedCat !== '__ALL__' && (it.category || 'Menu') !== selectedCat) {
        return false;
      }
      if (dietFilter !== 'all' && (it.dietType || 'none') !== dietFilter) {
        return false;
      }
      if (q) {
        const nameMatch = (it.name || '').toLowerCase().includes(q);
        const catMatch = (it.category || '').toLowerCase().includes(q);
        const variantMatch = Array.isArray(it.variants)
          ? it.variants.some((v) => (v.label || '').toLowerCase().includes(q))
          : false;
        if (!nameMatch && !catMatch && !variantMatch) return false;
      }
      return true;
    });
  }, [menuItems, selectedCat, dietFilter, searchQuery]);

  const qtyMap = useMemo(
    () =>
      new Map(
        cartItems.map((c) => [c.lineId || makeCartLineId(c.menuItemId, c.variantLabel), c.qty])
      ),
    [cartItems]
  );

  const itemCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const total = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  async function refreshCartAvailability() {
    const fresh = await refetch();
    const freshItems = fresh.data?.items;
    if (freshItems) {
      const result = syncWithMenu(slug, freshItems);
      const removed = Array.isArray(result) ? result : result?.removed || [];
      const priceChanges = Array.isArray(result) ? [] : result?.priceChanges || [];
      if (removed.length > 0) {
        setRemovedNotice(t('err.unavailable', { name: removed.join(', ') }));
      }
      if (priceChanges.length > 0) {
        setPriceNotice(`Prices updated: ${priceChanges.join(', ')}`);
      }
      return { removed, priceChanges };
    }
    return { removed: [], priceChanges: [] };
  }

  async function handleOpenCart() {
    setOrderError('');
    setRemovedNotice('');
    setPriceNotice('');
    setCartOpen(true);
    await refreshCartAvailability();
  }

  function handleSaveCustomerProfile() {
    const cleanName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(0, 10);
    if (!isValidCustomerName(cleanName)) {
      setProfileError(t('cart.invalidName'));
      return false;
    }
    if (!isValidCustomerPhone(cleanPhone)) {
      setProfileError(t('cart.invalidPhone'));
      return false;
    }
    setProfileError('');
    saveCustomerProfile(cleanName, cleanPhone);
    setCustomerName(cleanName);
    setCustomerPhone(cleanPhone);
    setEditingProfile(false);
    return true;
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setOrderError('');
    setRemovedNotice('');
    setPriceNotice('');

    if (!hasSavedProfile || editingProfile) {
      const ok = handleSaveCustomerProfile();
      if (!ok) {
        setOrderError(t('cart.profileRequired'));
        return;
      }
    }

    const finalName = useCustomerStore.getState().name;
    const finalPhone = useCustomerStore.getState().phone;
    if (!isValidCustomerName(finalName) || !isValidCustomerPhone(finalPhone)) {
      setEditingProfile(true);
      setOrderError(t('cart.profileRequired'));
      return;
    }

    setSubmitting(true);

    try {
      const { removed, priceChanges } = await refreshCartAvailability();
      if (removed.length > 0 || priceChanges.length > 0) {
        setSubmitting(false);
        return;
      }

      const res = await apiFetch(`/api/public/vendors/${slug}/orders`, {
        method: 'POST',
        body: {
          items: cartItems.map((i) => ({
            menuItemId: i.menuItemId,
            variantLabel: i.variantLabel || '',
            qty: i.qty,
          })),
          customerName: finalName,
          customerPhone: finalPhone,
          note: note.trim() || undefined,
          paymentMethod,
        },
      });
      clearCart(slug);
      saveRecentOrder(slug, {
        publicId: res.publicId,
        tokenNumber: res.tokenNumber,
        status: res.status,
        total: res.total,
      });
      watchOrder(res.publicId, {
        tokenNumber: res.tokenNumber,
        stallName: vendor?.stallName,
      });
      setCartOpen(false);
      navigate(`/order/${res.publicId}`);
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const cartPanelBody = (
    <form onSubmit={handlePlaceOrder} className="space-y-4">
      {removedNotice && (
        <div role="status" className="p-3 rounded-md bg-warning-soft text-warning border border-warning/30 text-xs font-semibold">
          {removedNotice}
        </div>
      )}

      {priceNotice && (
        <div role="status" className="p-3 rounded-md bg-info-soft text-info border border-info/30 text-xs font-semibold">
          {priceNotice}
        </div>
      )}

      {orderError && (
        <div role="alert" className="p-3 rounded-md bg-danger-soft text-danger border border-danger/30 text-xs font-semibold">
          {orderError}
        </div>
      )}

      {cartItems.length === 0 ? (
        <div className="border border-dashed border-border p-6 text-center rounded-card space-y-2 bg-background">
          <ShoppingBag className="w-6 h-6 text-text-muted mx-auto" />
          <p className="text-xs font-medium text-text-secondary">{t('cart.empty')}</p>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-divider border border-border rounded-card bg-background">
            {cartItems.map((line) => {
              const lineId = line.lineId || makeCartLineId(line.menuItemId, line.variantLabel);
              return (
                <li key={lineId} className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-text-primary truncate">
                      {line.emoji} {line.name}
                    </p>
                    {line.variantLabel && (
                      <p className="text-[11px] font-bold text-brand-strong">
                        {line.variantLabel}
                      </p>
                    )}
                    <p className="text-xs text-text-secondary tabular-nums mt-0.5">
                      {formatRupees(line.price * line.qty)}
                    </p>
                  </div>
                  <Stepper
                    value={line.qty}
                    onDecrement={() => setQty(slug, lineId, line.qty - 1)}
                    onIncrement={() => setQty(slug, lineId, line.qty + 1)}
                    label={line.variantLabel ? `${line.name} (${line.variantLabel})` : line.name}
                  />
                </li>
              );
            })}
          </ul>

          <div className="space-y-2.5">
            {hasSavedProfile && !editingProfile ? (
              <div className="p-3 rounded-md border border-border bg-background flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-brand-strong">
                    {t('cart.savedBadge')}
                  </p>
                  <p className="text-sm font-bold text-text-primary truncate">
                    {savedCustomerName}
                  </p>
                  <p className="text-xs font-mono text-text-secondary">
                    {savedCustomerPhone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingProfile(true)}
                  className="text-xs font-bold text-brand-strong hover:underline shrink-0 cursor-pointer"
                >
                  {t('cart.editProfile')}
                </button>
              </div>
            ) : (
              <div className="space-y-2 p-3 rounded-md border border-border bg-background">
                <p className="text-[11px] font-semibold text-text-secondary">
                  {t('cart.profileRequired')}
                </p>
                <input
                  type="text"
                  required
                  maxLength={30}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t('cart.nameHint')}
                  aria-label={t('cart.nameHint')}
                  autoComplete="name"
                  className="w-full min-h-[42px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
                />
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  pattern="[6-9][0-9]{9}"
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder={t('cart.phoneHint')}
                  aria-label={t('cart.phoneHint')}
                  autoComplete="tel"
                  className="w-full min-h-[42px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
                />
                {profileError && (
                  <p role="alert" className="text-xs font-semibold text-danger">
                    {profileError}
                  </p>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={handleSaveCustomerProfile}
                >
                  {t('cart.saveProfile')}
                </Button>
              </div>
            )}
            <input
              type="text"
              maxLength={140}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t('cart.noteHint')}
              aria-label={t('cart.noteHint')}
              className="w-full min-h-[42px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-xs font-bold text-text-secondary">{t('pay.method')}</legend>
            <div className={`grid gap-2 ${vendor?.upiId ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <label
                className={`min-h-[48px] p-2.5 rounded-md border flex items-center gap-2 cursor-pointer transition-colors ${
                  paymentMethod === 'cash'
                    ? 'bg-brand-soft border-brand text-brand-strong'
                    : 'bg-surface border-border text-text-primary'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cash"
                  checked={paymentMethod === 'cash'}
                  onChange={() => setPaymentMethod('cash')}
                  className="sr-only"
                />
                <Banknote className="w-4 h-4 shrink-0" />
                <span className="font-bold text-xs">{t('pay.cash')}</span>
              </label>

              {vendor?.upiId && (
                <label
                  className={`min-h-[48px] p-2.5 rounded-md border flex items-center gap-2 cursor-pointer transition-colors ${
                    paymentMethod === 'upi'
                      ? 'bg-brand-soft border-brand text-brand-strong'
                      : 'bg-surface border-border text-text-primary'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="upi"
                    checked={paymentMethod === 'upi'}
                    onChange={() => setPaymentMethod('upi')}
                    className="sr-only"
                  />
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span className="font-bold text-xs">{t('pay.upi')}</span>
                </label>
              )}
            </div>
          </fieldset>

          <div className="pt-2 border-t border-divider space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-text-secondary">{t('cart.total')}</span>
              <span className="font-display text-xl font-extrabold tabular-nums text-text-primary">
                {formatRupees(total)}
              </span>
            </div>

            <Button type="submit" size="lg" fullWidth loading={submitting} disabled={!vendor?.isOpen}>
              {submitting ? t('cart.placing') : `${t('cart.place')} • ${formatRupees(total)}`}
            </Button>
          </div>
        </>
      )}
    </form>
  );

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center">
        <PageLoader label="Loading menu..." />
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <div className="bg-surface border border-border rounded-card shadow-card p-6 max-w-md w-full text-center space-y-3">
          <p className="font-display text-xl font-bold text-text-primary">
            {error?.message || 'Stall not found.'}
          </p>
          <p className="text-sm text-text-secondary">
            Check the QR code or stall code and try again.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button onClick={() => refetch()}>Retry</Button>
            <Link to="/">
              <Button variant="secondary">Back to Stall Directory</Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const layoutMode = vendor.customerLayout || 'grid';

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <ShutterHeader
        stallName={vendor.stallName}
        isOpen={vendor.isOpen}
        vendorLang={vendor.language}
        logoType={vendor.logoType}
        logoIcon={vendor.logoIcon}
        logoText={vendor.logoText}
        logoUrl={vendor.logoUrl}
        onOpenNav={() => setMobilePanelOpen(true)}
        rightSlot={
          <div className="flex items-center gap-2">
            <SoundPicker
              enabled={soundEnabled}
              onToggleEnabled={toggleSound}
              soundEffect={soundEffect}
              onSelectSound={selectSound}
              label="Ready Alert Sound"
              compact
            />
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-pill border text-[11px] font-bold uppercase tracking-wider ${
                liveConnected
                  ? 'bg-success-soft text-success border-success/40'
                  : 'bg-warning-soft text-warning border-warning/40'
              }`}
              title={liveConnected ? t('order.live') : t('order.reconnecting')}
            >
              <Radio className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline">
                {liveConnected ? t('order.live') : t('order.reconnecting')}
              </span>
            </span>
          </div>
        }
      />

      <div className="flex-1 max-w-content w-full mx-auto flex">
        <CustomerSidepanel
          vendor={vendor}
          activeView={activeView}
          onSelectView={setActiveView}
          categories={categories}
          selectedCat={selectedCat}
          onSelectCat={setSelectedCat}
          recentOrdersCount={recentOrders.length}
          mobileOpen={mobilePanelOpen}
          onCloseMobile={() => setMobilePanelOpen(false)}
        />

        {/* Center Main Panel */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 pb-24 lg:pb-8 space-y-5">
          {readyAlerts.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-md bg-brand text-text-on-brand border border-brand-strong shadow-elevated new-order-pulse">
              <Link
                to={`/order/${readyAlerts[0].publicId}`}
                className="font-extrabold text-xs sm:text-sm uppercase tracking-wider hover:underline flex items-center gap-2"
              >
                <Bell className="w-4 h-4 shrink-0" />
                <span>
                  {readyAlerts[0].tokenNumber
                    ? `Token #${readyAlerts[0].tokenNumber} is Ready!`
                    : 'Your order is Ready!'}{' '}
                  — View Order
                </span>
              </Link>
              <button
                type="button"
                onClick={() => stopCustomerAlert()}
                className="min-h-[36px] px-3 rounded-md bg-white/20 hover:bg-white/30 text-white font-bold text-xs uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <VolumeX className="w-4 h-4" />
                <span>Stop</span>
              </button>
            </div>
          )}

          {recentOrder && soundEnabled && !audioUnlocked && (
            <button
              type="button"
              onClick={enableSound}
              className="w-full min-h-[40px] px-4 py-2 rounded-md bg-warning-soft text-warning border border-warning font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              <span>Tap to enable ready alert sound</span>
            </button>
          )}

          {recentOrder && (
            <Link
              to={`/order/${recentOrder.publicId}`}
              className="flex items-center justify-between gap-3 p-3.5 rounded-card bg-brand-soft border border-brand/40 text-brand-strong shadow-card"
            >
              <span className="inline-flex items-center gap-2 font-bold text-xs sm:text-sm">
                <Ticket className="w-4 h-4 shrink-0" />
                <span>
                  {t('order.activeChip', {
                    token: recentOrder.tokenNumber,
                    status: t(`status.${recentOrder.status}`),
                  })}
                </span>
              </span>
              <span className="text-xs font-bold underline shrink-0">{t('customer.track')}</span>
            </Link>
          )}

          {activeView === 'menu' && !vendor.isOpen && (
            <div className="bg-surface border border-border rounded-card shadow-card p-8 sm:p-10 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-danger-soft border border-danger/30 text-danger flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-extrabold text-text-primary">
                  Shop is closed now
                </h2>
                <p className="text-sm text-text-secondary max-w-md mx-auto">
                  {vendor.stallName} is not taking orders right now.
                </p>
              </div>
              {vendor.nextOpenLabel ? (
                <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-pill bg-brand-soft border border-brand/30 text-brand-strong text-sm font-bold">
                  <CalendarClock className="w-4 h-4 shrink-0" />
                  <span>Return {vendor.nextOpenLabel}</span>
                </div>
              ) : (
                <p className="text-xs font-semibold text-text-muted">
                  Please check back later when the shop reopens.
                </p>
              )}
              {vendor.scheduleEnabled && Array.isArray(vendor.openDays) && vendor.openDays.length > 0 && (
                <div className="pt-4 border-t border-divider max-w-sm mx-auto text-xs text-text-secondary space-y-1">
                  <p className="font-bold text-text-primary">Scheduled Hours</p>
                  <p>
                    {vendor.openDays
                      .map((d) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d])
                      .join(', ')}
                  </p>
                  <p className="font-mono font-semibold text-text-primary">
                    {vendor.openTime} – {vendor.closeTime} (IST)
                  </p>
                </div>
              )}
            </div>
          )}

          {activeView === 'menu' && vendor.isOpen && (
            <>
              {/* Vendor-Designed Hero Banner */}
              <div className="relative rounded-lg overflow-hidden border border-border bg-sidebar-bg text-white shadow-card">
                {vendor.heroBannerUrl ? (
                  <img
                    src={vendor.heroBannerUrl}
                    alt={vendor.stallName}
                    className="w-full h-40 sm:h-48 object-cover opacity-80"
                  />
                ) : (
                  <div className="h-36 sm:h-40 bg-gradient-to-r from-sidebar-bg via-sidebar-surface to-brand/70" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-end justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <BrandMark
                      logoType={vendor.logoType}
                      logoIcon={vendor.logoIcon}
                      logoText={vendor.logoText}
                      logoUrl={vendor.logoUrl}
                      stallName={vendor.stallName}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h2 className="font-display text-xl sm:text-2xl font-extrabold truncate">
                        {vendor.stallName}
                      </h2>
                      {vendor.tagline && (
                        <p className="text-xs sm:text-sm text-white/85 truncate max-w-[48ch]">
                          {vendor.tagline}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={vendor.isOpen ? 'ready' : 'cancelled'}>
                      {vendor.isOpen ? t('shop.open') : t('shop.closed')}
                    </Badge>
                    {vendor.upiId && <Badge tone="neutral">UPI Ready</Badge>}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dishes..."
                    aria-label="Search dishes"
                    className="w-full min-h-[40px] pl-9 pr-9 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="w-7 h-7 rounded-full inline-flex items-center justify-center text-text-muted hover:text-text-primary hover:bg-surface-secondary absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'veg', label: 'Veg', diet: 'veg' },
                    { id: 'egg', label: 'Egg', diet: 'egg' },
                    { id: 'non-veg', label: 'Non-Veg', diet: 'non-veg' },
                  ].map((opt) => {
                    const active = dietFilter === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDietFilter(opt.id)}
                        className={`shrink-0 inline-flex items-center gap-1.5 min-h-[36px] px-2.5 rounded-pill border text-xs font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-brand-soft border-brand text-brand-strong'
                            : 'bg-surface border-border text-text-secondary hover:border-border-strong'
                        }`}
                      >
                        {opt.diet && <DietMark dietType={opt.diet} />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-divider">
                <h3 className="font-display text-lg font-bold text-text-primary">
                  {selectedCat === '__ALL__' ? t('customer.navMenu') : selectedCat}
                </h3>
                <span className="text-xs font-semibold text-text-muted tabular-nums">
                  {visibleItems.length} items
                </span>
              </div>

              {categories.length > 1 && (
                <div className="lg:hidden -mx-4 px-4 py-1 flex items-center gap-2 overflow-x-auto">
                  <Chip active={selectedCat === '__ALL__'} onClick={() => setSelectedCat('__ALL__')}>
                    {t('menu.all')}
                  </Chip>
                  {categories.map((cat) => (
                    <Chip key={cat} active={selectedCat === cat} onClick={() => setSelectedCat(cat)}>
                      {cat}
                    </Chip>
                  ))}
                </div>
              )}

              {visibleItems.length === 0 ? (
                <div className="bg-surface border border-border rounded-card p-8 text-center text-sm text-text-secondary space-y-3">
                  <p>
                    {menuItems.length === 0
                      ? 'No menu items published yet.'
                      : 'No dishes match your search or filter.'}
                  </p>
                  {menuItems.length > 0 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSearchQuery('');
                        setDietFilter('all');
                        setSelectedCat('__ALL__');
                      }}
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              ) : (
                <div
                  className={
                    layoutMode === 'grid'
                      ? 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'
                      : 'grid grid-cols-1 xl:grid-cols-2 gap-3'
                  }
                >
                  {visibleItems.map((item) => (
                    <MenuItemRow
                      key={item._id}
                      item={item}
                      qtyMap={qtyMap}
                      disabled={!vendor.isOpen}
                      vendorLang={vendor.language}
                      layout={layoutMode}
                      onAdd={(variant) => addItem(slug, item, variant)}
                      onDecrement={(lineId, curQty) => setQty(slug, lineId, curQty - 1)}
                      onIncrement={(lineId, curQty) => setQty(slug, lineId, curQty + 1)}
                      onOpenReviews={(dish) => setReviewItem(dish)}
                    />
                  ))}
                </div>
              )}
            </>
          )}

          {activeView === 'orders' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-divider pb-2">
                <h2 className="font-display text-lg font-bold text-text-primary">
                  {t('customer.navOrders')}
                </h2>
                <Button variant="secondary" size="sm" onClick={() => setActiveView('menu')}>
                  {t('customer.navMenu')}
                </Button>
              </div>
              {recentOrders.length === 0 ? (
                <div className="bg-surface border border-border rounded-card p-8 text-center text-sm text-text-secondary">
                  {t('customer.noOrders')}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {recentOrders.map((ord) => (
                    <Link
                      key={ord.publicId}
                      to={`/order/${ord.publicId}`}
                      className="bg-surface border border-border hover:border-brand/50 rounded-card shadow-card p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="px-2.5 py-1 bg-brand-soft text-brand-strong font-display text-lg font-extrabold tabular-nums rounded-md">
                          #{ord.tokenNumber}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-text-primary">
                            {ord.total ? formatRupees(ord.total) : 'Order'}
                          </p>
                          <p className="text-xs font-mono text-text-muted">{ord.publicId}</p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-strong">
                        <span>{t('customer.track')}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeView === 'info' && (
            <div className="space-y-4">
              <div className="border-b border-divider pb-2">
                <h2 className="font-display text-lg font-bold text-text-primary">
                  {t('customer.navInfo')}
                </h2>
              </div>
              <div className="bg-surface border border-border rounded-card shadow-card p-5 space-y-4">
                <div className="flex items-center gap-3">
                  <BrandMark
                    logoType={vendor.logoType}
                    logoIcon={vendor.logoIcon}
                    logoText={vendor.logoText}
                    logoUrl={vendor.logoUrl}
                    stallName={vendor.stallName}
                    size="xl"
                  />
                  <div>
                    <h3 className="font-display text-xl font-extrabold">{vendor.stallName}</h3>
                    {vendor.tagline && (
                      <p className="text-sm text-text-secondary mt-0.5">{vendor.tagline}</p>
                    )}
                    <p className="text-xs font-mono text-text-muted mt-0.5">/v/{vendor.slug}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-divider text-sm">
                  <div className="p-3 border border-border bg-background rounded-md">
                    <p className="text-xs font-bold text-text-muted">Counter Status</p>
                    <p className="font-bold mt-1 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-brand-strong" />
                      <span>{vendor.isOpen ? t('shop.open') : t('shop.closed')}</span>
                    </p>
                  </div>
                  <div className="p-3 border border-border bg-background rounded-md">
                    <p className="text-xs font-bold text-text-muted">Accepted Payments</p>
                    <p className="font-bold mt-1">
                      {vendor.upiId ? `Cash & UPI (${vendor.upiId})` : 'Cash at counter'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Persistent Cart Panel (Desktop) */}
        <aside className="hidden lg:flex w-80 xl:w-96 shrink-0 border-l border-border bg-surface sticky top-[65px] h-[calc(100dvh-65px)] flex-col">
          <div className="px-4 py-3.5 border-b border-border bg-surface-secondary flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-brand-strong" />
              <h2 className="font-display text-sm font-bold">{t('cart.title')}</h2>
            </div>
            {itemCount > 0 && (
              <Badge tone="neutral">
                {itemCount === 1 ? t('cart.item') : t('cart.items', { count: itemCount })}
              </Badge>
            )}
          </div>
          <div className="p-4 flex-1 overflow-y-auto">{cartPanelBody}</div>
        </aside>
      </div>

      <CartBar
        itemCount={itemCount}
        total={total}
        vendorLang={vendor.language}
        onOpen={handleOpenCart}
      />

      <Sheet open={cartOpen} onClose={() => setCartOpen(false)} title={t('cart.title')}>
        {cartPanelBody}
      </Sheet>

      <DishReviewsSheet
        open={Boolean(reviewItem)}
        onClose={() => setReviewItem(null)}
        item={reviewItem}
        slug={slug}
      />
    </div>
  );
}
