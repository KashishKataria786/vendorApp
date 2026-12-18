import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Banknote, Smartphone, Lock, Ticket } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { useT } from '../../i18n/index.js';
import { loadRecentOrder, saveRecentOrder, useCartStore } from '../../store/cartStore.js';
import { ShutterHeader } from '../../components/ShutterHeader.jsx';
import { Chip } from '../../components/ui/Chip.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { Sheet } from '../../components/ui/Sheet.jsx';
import { Stepper } from '../../components/ui/Stepper.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { MenuItemRow } from '../../components/MenuItemRow.jsx';
import { CartBar } from '../../components/CartBar.jsx';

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

  const [selectedCat, setSelectedCat] = useState('__ALL__');
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [orderError, setOrderError] = useState('');
  const [removedNotice, setRemovedNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [recentOrder, setRecentOrder] = useState(null);

  useEffect(() => {
    initSlug(slug);
    setRecentOrder(loadRecentOrder(slug));
  }, [slug, initSlug]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['public-vendor', slug],
    queryFn: () => apiFetch(`/api/public/vendors/${slug}`),
  });

  const vendor = data?.vendor;
  const menuItems = data?.items || [];
  const { t } = useT(vendor?.language);

  useEffect(() => {
    if (!recentOrder?.publicId) return;
    apiFetch(`/api/public/orders/${recentOrder.publicId}`)
      .then((res) => {
        if (res?.order && !['done', 'cancelled'].includes(res.order.status)) {
          setRecentOrder(res.order);
        } else {
          setRecentOrder(null);
        }
      })
      .catch(() => {});
  }, [recentOrder?.publicId]);

  const categories = useMemo(() => {
    const seen = new Set();
    for (const it of menuItems) {
      seen.add(it.category || 'Menu');
    }
    return Array.from(seen);
  }, [menuItems]);

  const visibleItems = useMemo(() => {
    if (selectedCat === '__ALL__') return menuItems;
    return menuItems.filter((it) => (it.category || 'Menu') === selectedCat);
  }, [menuItems, selectedCat]);

  const qtyMap = useMemo(
    () => new Map(cartItems.map((c) => [c.menuItemId, c.qty])),
    [cartItems]
  );

  const itemCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const total = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  async function handleOpenCart() {
    setOrderError('');
    setRemovedNotice('');
    setCartOpen(true);
    const fresh = await refetch();
    const freshItems = fresh.data?.items;
    if (freshItems) {
      const removed = syncWithMenu(slug, freshItems);
      if (removed.length > 0) {
        setRemovedNotice(t('err.unavailable', { name: removed.join(', ') }));
      }
    }
  }

  async function handlePlaceOrder(e) {
    e.preventDefault();
    if (cartItems.length === 0) return;
    setOrderError('');
    setSubmitting(true);

    try {
      const res = await apiFetch(`/api/public/vendors/${slug}/orders`, {
        method: 'POST',
        body: {
          items: cartItems.map((i) => ({ menuItemId: i.menuItemId, qty: i.qty })),
          customerName: customerName.trim() || undefined,
          note: note.trim() || undefined,
          paymentMethod,
        },
      });
      clearCart(slug);
      saveRecentOrder(slug, {
        publicId: res.publicId,
        tokenNumber: res.tokenNumber,
        status: res.status,
      });
      setCartOpen(false);
      navigate(`/order/${res.publicId}`);
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-chalk">
        <div className="h-24 shutter-bg" />
        <div className="max-w-3xl mx-auto p-4 space-y-3">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="min-h-dvh bg-chalk flex items-center justify-center p-4">
        <div className="bg-paper border-2 border-ink rounded-card p-6 max-w-md w-full text-center space-y-3">
          <p className="text-lg font-bold">{error?.message || 'Stall not found.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-chalk pb-28">
      <ShutterHeader
        stallName={vendor.stallName}
        isOpen={vendor.isOpen}
        vendorLang={vendor.language}
      />

      {!vendor.isOpen && (
        <div className="bg-mirchi-soft text-mirchi border-b border-mirchi/30 px-4 py-2.5">
          <div className="max-w-3xl mx-auto flex items-center gap-2 text-sm font-bold">
            <Lock className="w-4 h-4 shrink-0" />
            <span>{t('err.closed')}</span>
          </div>
        </div>
      )}

      {recentOrder && (
        <div className="max-w-3xl mx-auto px-4 pt-3">
          <Link
            to={`/order/${recentOrder.publicId}`}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-pill bg-signboard text-ink border-2 border-ink shadow-hard text-sm font-bold"
          >
            <Ticket className="w-4 h-4" />
            <span>
              {t('order.activeChip', {
                token: recentOrder.tokenNumber,
                status: t(`status.${recentOrder.status}`),
              })}
            </span>
          </Link>
        </div>
      )}

      {categories.length > 1 && (
        <div className="sticky top-0 z-20 bg-chalk/95 border-b border-line px-4 py-2.5">
          <div className="max-w-3xl mx-auto flex items-center gap-2 overflow-x-auto no-scrollbar">
            <Chip active={selectedCat === '__ALL__'} onClick={() => setSelectedCat('__ALL__')}>
              {t('menu.all')}
            </Chip>
            {categories.map((cat) => (
              <Chip
                key={cat}
                active={selectedCat === cat}
                onClick={() => setSelectedCat(cat)}
              >
                {cat}
              </Chip>
            ))}
          </div>
        </div>
      )}

      <main className="max-w-3xl mx-auto p-4 space-y-2.5">
        {visibleItems.map((item) => (
          <MenuItemRow
            key={item._id}
            item={item}
            qty={qtyMap.get(item._id) || 0}
            disabled={!vendor.isOpen}
            vendorLang={vendor.language}
            onAdd={() => addItem(slug, item)}
            onDecrement={() => setQty(slug, item._id, (qtyMap.get(item._id) || 1) - 1)}
            onIncrement={() => setQty(slug, item._id, (qtyMap.get(item._id) || 0) + 1)}
          />
        ))}
      </main>

      <CartBar
        itemCount={itemCount}
        total={total}
        vendorLang={vendor.language}
        onOpen={handleOpenCart}
      />

      <Sheet open={cartOpen} onClose={() => setCartOpen(false)} title={t('cart.title')}>
        <form onSubmit={handlePlaceOrder} className="space-y-4">
          {removedNotice && (
            <div role="status" className="p-3 rounded-btn bg-signboard/30 text-ink border border-ink text-sm font-semibold">
              {removedNotice}
            </div>
          )}

          {orderError && (
            <div role="alert" className="p-3 rounded-btn bg-mirchi-soft text-mirchi border border-mirchi/30 text-sm font-semibold">
              {orderError}
            </div>
          )}

          <div className="divide-y divide-line">
            {cartItems.map((line) => (
              <div key={line.menuItemId} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-base truncate">
                    {line.emoji} {line.name}
                  </p>
                  <p className="text-sm text-muted tabular-nums">
                    {formatRupees(line.price * line.qty)}
                  </p>
                </div>
                <Stepper
                  value={line.qty}
                  label={line.name}
                  onDecrement={() => setQty(slug, line.menuItemId, line.qty - 1)}
                  onIncrement={() => setQty(slug, line.menuItemId, line.qty + 1)}
                />
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <input
              type="text"
              maxLength={30}
              placeholder={t('cart.nameHint')}
              aria-label={t('cart.nameHint')}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
            />
            <input
              type="text"
              maxLength={140}
              placeholder={t('cart.noteHint')}
              aria-label={t('cart.noteHint')}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
            />
          </div>

          <div>
            <p className="text-sm font-bold mb-2">{t('pay.method')}</p>
            <div className={`grid gap-3 ${vendor.upiId ? 'grid-cols-2' : 'grid-cols-1'}`}>
              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`min-h-[56px] p-3 rounded-card border-2 flex items-center gap-2 font-bold text-sm cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'bg-shutter-soft border-ink text-shutter-strong'
                    : 'bg-paper border-line text-ink'
                }`}
              >
                <Banknote className="w-5 h-5 shrink-0" />
                <span>{t('pay.cash')}</span>
              </button>

              {vendor.upiId && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod('upi')}
                  className={`min-h-[56px] p-3 rounded-card border-2 flex items-center gap-2 font-bold text-sm cursor-pointer ${
                    paymentMethod === 'upi'
                      ? 'bg-shutter-soft border-ink text-shutter-strong'
                      : 'bg-paper border-line text-ink'
                  }`}
                >
                  <Smartphone className="w-5 h-5 shrink-0" />
                  <span>{t('pay.upi')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-line text-lg font-bold">
            <span>{t('cart.total')}</span>
            <span className="tabular-nums">{formatRupees(total)}</span>
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            disabled={submitting || cartItems.length === 0 || !vendor.isOpen}
          >
            {submitting
              ? t('cart.placing')
              : `${t('cart.place')} (${formatRupees(total)})`}
          </Button>
        </form>
      </Sheet>
    </div>
  );
}
