import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, UtensilsCrossed } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { Button } from '../../components/ui/Button.jsx';
import { Switch } from '../../components/ui/Switch.jsx';
import { Sheet } from '../../components/ui/Sheet.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Toast } from '../../components/ui/Toast.jsx';

const QUICK_ITEMS = [
  { name: 'Masala chai', price: 15, category: 'Chai', emoji: '☕' },
  { name: 'Samosa (2 pc)', price: 30, category: 'Snacks', emoji: '🥟' },
  { name: 'Maggi', price: 40, category: 'Snacks', emoji: '🍜' },
  { name: 'Nimbu soda', price: 25, category: 'Cold drinks', emoji: '🍋' },
];

const EMOJI_CHOICES = ['☕', '🥟', '🍜', '🍞', '🍋', '🧋', '🍛', '🥤', '🍪', '🍽️'];

const EMPTY_FORM = {
  id: null,
  name: '',
  price: '',
  category: 'Menu',
  emoji: '☕',
  isAvailable: true,
};

export default function MenuManagerPage() {
  const vendor = useAuthStore((s) => s.vendor);
  const { t } = useT(vendor?.language);
  const queryClient = useQueryClient();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['vendor-menu'],
    queryFn: () => apiFetch('/api/menu', { auth: true }),
  });

  const items = data?.items || [];

  const grouped = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const cat = item.category || 'Menu';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(item);
    }
    return Array.from(map.entries());
  }, [items]);

  const toggleMutation = useMutation({
    mutationFn: ({ id, isAvailable }) =>
      apiFetch(`/api/menu/${id}`, {
        method: 'PATCH',
        auth: true,
        body: { isAvailable },
      }),
    onMutate: async ({ id, isAvailable }) => {
      await queryClient.cancelQueries({ queryKey: ['vendor-menu'] });
      const prev = queryClient.getQueryData(['vendor-menu']);
      queryClient.setQueryData(['vendor-menu'], (old) => ({
        ...old,
        items: (old?.items || []).map((it) => (it._id === id ? { ...it, isAvailable } : it)),
      }));
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['vendor-menu'], ctx.prev);
      setToast(err.message);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload) => {
      if (payload.id) {
        return apiFetch(`/api/menu/${payload.id}`, {
          method: 'PATCH',
          auth: true,
          body: {
            name: payload.name,
            price: payload.price,
            category: payload.category,
            emoji: payload.emoji,
            isAvailable: payload.isAvailable,
          },
        });
      }
      return apiFetch('/api/menu', {
        method: 'POST',
        auth: true,
        body: {
          name: payload.name,
          price: payload.price,
          category: payload.category,
          emoji: payload.emoji,
          isAvailable: payload.isAvailable,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      setSheetOpen(false);
    },
    onError: (err) => {
      setFormError(err.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) =>
      apiFetch(`/api/menu/${id}`, {
        method: 'DELETE',
        auth: true,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      setSheetOpen(false);
    },
    onError: (err) => {
      setFormError(err.message);
    },
  });

  function openNew(prefill = null) {
    setFormError('');
    setForm(
      prefill
        ? {
            id: null,
            name: prefill.name,
            price: String(prefill.price),
            category: prefill.category,
            emoji: prefill.emoji,
            isAvailable: true,
          }
        : EMPTY_FORM
    );
    setSheetOpen(true);
  }

  function openEdit(item) {
    setFormError('');
    setForm({
      id: item._id,
      name: item.name,
      price: String(item.price),
      category: item.category || 'Menu',
      emoji: item.emoji || '🍽️',
      isAvailable: item.isAvailable,
    });
    setSheetOpen(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const priceNum = Number.parseInt(form.price, 10);
    if (!Number.isInteger(priceNum) || priceNum < 1 || priceNum > 9999) {
      setFormError('Price must be between ₹1 and ₹9999.');
      return;
    }
    saveMutation.mutate({
      id: form.id,
      name: form.name.trim(),
      price: priceNum,
      category: form.category.trim() || 'Menu',
      emoji: form.emoji.trim() || '🍽️',
      isAvailable: form.isAvailable,
    });
  }

  return (
    <div className="space-y-5 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-[28px] leading-[34px]">{t('menuMgr.title')}</h1>
        <Button onClick={() => openNew()}>
          <Plus className="w-5 h-5" />
          <span>{t('menuMgr.addItem')}</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : items.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={UtensilsCrossed}
            message={t('empty.menu')}
            action={
              <Button onClick={() => openNew()}>
                <Plus className="w-5 h-5" />
                <span>{t('menuMgr.addItem')}</span>
              </Button>
            }
          />
          <div className="bg-paper border border-line rounded-card p-4">
            <p className="text-sm font-bold mb-2">{t('menuMgr.quickAdd')}</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_ITEMS.map((qi) => (
                <button
                  key={qi.name}
                  type="button"
                  onClick={() => openNew(qi)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-pill border border-ink bg-chalk text-sm font-semibold hover:bg-shutter-soft cursor-pointer"
                >
                  <span>{qi.emoji}</span>
                  <span>{qi.name}</span>
                  <span className="text-muted">{formatRupees(qi.price)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, catItems]) => (
            <section key={category} className="space-y-2">
              <h2 className="text-lg font-bold text-ink px-1">{category}</h2>
              <div className="space-y-2">
                {catItems.map((item) => (
                  <div
                    key={item._id}
                    className="bg-paper border border-line rounded-card p-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <span
                        className="w-12 h-12 rounded-pill bg-shutter-soft flex items-center justify-center text-2xl shrink-0"
                        aria-hidden="true"
                      >
                        {item.emoji}
                      </span>
                      <div className="min-w-0">
                        <p className={`font-bold text-base truncate ${!item.isAvailable ? 'text-muted line-through' : ''}`}>
                          {item.name}
                        </p>
                        <p className="text-sm font-semibold text-muted tabular-nums">
                          {formatRupees(item.price)}
                        </p>
                      </div>
                    </button>

                    <Switch
                      checked={item.isAvailable}
                      onChange={(checked) => toggleMutation.mutate({ id: item._id, isAvailable: checked })}
                      label={t('menuMgr.available')}
                    />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={form.id ? t('menuMgr.editItem') : t('menuMgr.addItem')}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-btn bg-mirchi-soft text-mirchi text-sm font-semibold">
              {formError}
            </div>
          )}

          <div>
            <label htmlFor="item-name" className="block text-sm font-semibold mb-1">
              {t('menuMgr.name')}
            </label>
            <input
              id="item-name"
              type="text"
              required
              maxLength={40}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="item-price" className="block text-sm font-semibold mb-1">
                {t('menuMgr.price')}
              </label>
              <input
                id="item-price"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={9999}
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>

            <div>
              <label htmlFor="item-category" className="block text-sm font-semibold mb-1">
                {t('menuMgr.category')}
              </label>
              <input
                id="item-category"
                type="text"
                maxLength={20}
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full min-h-[48px] px-3 rounded-btn border-2 border-line bg-paper text-ink focus:border-shutter outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold mb-1.5">{t('menuMgr.emoji')}</span>
            <div className="flex flex-wrap gap-2">
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, emoji: em }))}
                  className={`w-11 h-11 rounded-pill text-xl inline-flex items-center justify-center border-2 cursor-pointer ${
                    form.emoji === em ? 'bg-signboard border-ink' : 'bg-chalk border-line'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            {form.id && (
              <Button
                variant="danger"
                onClick={() => deleteMutation.mutate(form.id)}
                disabled={deleteMutation.isPending}
                aria-label={t('menuMgr.delete')}
              >
                <Trash2 className="w-5 h-5" />
              </Button>
            )}
            <Button type="submit" fullWidth size="lg" disabled={saveMutation.isPending}>
              {t('menuMgr.save')}
            </Button>
          </div>
        </form>
      </Sheet>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
