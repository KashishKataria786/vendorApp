import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, Plus, Trash2, Users, UtensilsCrossed, X } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { Button } from '../../components/ui/Button.jsx';
import { Switch } from '../../components/ui/Switch.jsx';
import { Sheet } from '../../components/ui/Sheet.jsx';
import { PageLoader } from '../../components/ui/Spinner.jsx';
import { EmptyState } from '../../components/ui/EmptyState.jsx';
import { Toast } from '../../components/ui/Toast.jsx';
import { ImageUploadField } from '../../components/ImageUploadField.jsx';
import { DietMark } from '../../components/DietMark.jsx';
import { StarRating } from '../../components/StarRating.jsx';

const QUICK_ITEMS = [
  { name: 'Masala chai', price: 15, category: 'Chai', emoji: '☕', dietType: 'veg', serves: '1' },
  {
    name: 'Samosa (2 pc)',
    price: 30,
    category: 'Snacks',
    emoji: '🥟',
    dietType: 'veg',
    serves: '1-2',
    variants: [
      { label: 'Half Plate (1 pc)', price: 15 },
      { label: 'Full Plate (2 pc)', price: 30 },
    ],
  },
  {
    name: 'Maggi',
    price: 40,
    category: 'Snacks',
    emoji: '🍜',
    dietType: 'veg',
    serves: '1-2',
    variants: [
      { label: 'Half Plate', price: 40 },
      { label: 'Full Plate', price: 70 },
    ],
  },
  { name: 'Nimbu soda', price: 25, category: 'Cold drinks', emoji: '🍋', dietType: 'veg', serves: '1' },
];

const EMOJI_CHOICES = ['☕', '🥟', '🍜', '🍞', '🍋', '🧋', '🍛', '🥤', '🍪', '🥚', '🍗', '🍽️'];

const DIET_OPTIONS = [
  { id: 'veg', label: 'Veg' },
  { id: 'egg', label: 'Egg' },
  { id: 'non-veg', label: 'Non-Veg' },
  { id: 'none', label: 'None' },
];

const EMPTY_FORM = {
  id: null,
  name: '',
  price: '',
  category: 'Menu',
  emoji: '☕',
  imageUrl: '',
  dietType: 'veg',
  serves: '',
  variants: [],
  isAvailable: true,
  isHidden: false,
};

function formatItemPriceDisplay(item) {
  if (Array.isArray(item.variants) && item.variants.length > 0) {
    const prices = item.variants.map((v) => v.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? formatRupees(min) : `${formatRupees(min)} – ${formatRupees(max)}`;
  }
  return formatRupees(item.price);
}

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
      queryClient.invalidateQueries({ queryKey: ['public-vendor', vendor?.slug] });
    },
  });

  const toggleHideMutation = useMutation({
    mutationFn: ({ id, isHidden }) =>
      apiFetch(`/api/menu/${id}`, {
        method: 'PATCH',
        auth: true,
        body: { isHidden },
      }),
    onMutate: async ({ id, isHidden }) => {
      await queryClient.cancelQueries({ queryKey: ['vendor-menu'] });
      const prev = queryClient.getQueryData(['vendor-menu']);
      queryClient.setQueryData(['vendor-menu'], (old) => ({
        ...old,
        items: (old?.items || []).map((it) => (it._id === id ? { ...it, isHidden } : it)),
      }));
      return { prev };
    },
    onError: (err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(['vendor-menu'], ctx.prev);
      setToast(err.message);
    },
    onSuccess: (_data, { isHidden }) => {
      setToast(isHidden ? 'Dish hidden from customer menu' : 'Dish visible on customer menu');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      queryClient.invalidateQueries({ queryKey: ['public-vendor', vendor?.slug] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (payload) => {
      const body = {
        name: payload.name,
        price: payload.price,
        category: payload.category,
        emoji: payload.emoji,
        imageUrl: payload.imageUrl || '',
        dietType: payload.dietType,
        serves: payload.serves,
        variants: payload.variants,
        isAvailable: payload.isAvailable,
        isHidden: payload.isHidden,
      };
      if (payload.id) {
        return apiFetch(`/api/menu/${payload.id}`, {
          method: 'PATCH',
          auth: true,
          body,
        });
      }
      return apiFetch('/api/menu', {
        method: 'POST',
        auth: true,
        body,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor-menu'] });
      queryClient.invalidateQueries({ queryKey: ['public-vendor', vendor?.slug] });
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
      queryClient.invalidateQueries({ queryKey: ['public-vendor', vendor?.slug] });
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
            imageUrl: prefill.imageUrl || '',
            dietType: prefill.dietType || 'veg',
            serves: prefill.serves || '',
            variants: (prefill.variants || []).map((v) => ({
              label: v.label,
              price: String(v.price),
            })),
            isAvailable: true,
            isHidden: false,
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
      imageUrl: item.imageUrl || '',
      dietType: item.dietType || 'veg',
      serves: item.serves || '',
      variants: (item.variants || []).map((v) => ({
        label: v.label,
        price: String(v.price),
      })),
      isAvailable: item.isAvailable,
      isHidden: Boolean(item.isHidden),
    });
    setSheetOpen(true);
  }

  function addHalfFullPreset() {
    const base = Number.parseInt(form.price, 10) || 40;
    setForm((f) => ({
      ...f,
      variants: [
        { label: 'Half Plate', price: String(base) },
        { label: 'Full Plate', price: String(Math.round(base * 1.75)) },
      ],
    }));
  }

  function addBlankVariant() {
    setForm((f) => {
      if (f.variants.length >= 6) return f;
      return {
        ...f,
        variants: [...f.variants, { label: '', price: '' }],
      };
    });
  }

  function updateVariant(idx, field, value) {
    setForm((f) => ({
      ...f,
      variants: f.variants.map((v, i) => (i === idx ? { ...v, [field]: value } : v)),
    }));
  }

  function removeVariant(idx) {
    setForm((f) => ({
      ...f,
      variants: f.variants.filter((_, i) => i !== idx),
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const cleanedVariants = [];
    for (const v of form.variants) {
      const label = v.label.trim();
      const vPrice = Number.parseInt(v.price, 10);
      if (!label) {
        setFormError('Each portion/variant needs a name (e.g. Half Plate, Full Plate).');
        return;
      }
      if (!Number.isInteger(vPrice) || vPrice < 1 || vPrice > 9999) {
        setFormError(`Price for "${label}" must be between ₹1 and ₹9999.`);
        return;
      }
      cleanedVariants.push({ label, price: vPrice });
    }

    let priceNum = Number.parseInt(form.price, 10);
    if (cleanedVariants.length > 0) {
      priceNum = Math.min(...cleanedVariants.map((v) => v.price));
    } else if (!Number.isInteger(priceNum) || priceNum < 1 || priceNum > 9999) {
      setFormError('Price must be between ₹1 and ₹9999.');
      return;
    }

    saveMutation.mutate({
      id: form.id,
      name: form.name.trim(),
      price: priceNum,
      category: form.category.trim() || 'Menu',
      emoji: form.emoji.trim() || '🍽️',
      imageUrl: form.imageUrl.trim(),
      dietType: form.dietType,
      serves: form.serves.trim(),
      variants: cleanedVariants,
      isAvailable: form.isAvailable,
      isHidden: form.isHidden,
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-divider">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-text-primary">
            {t('menuMgr.title')}
          </h1>
          <p className="text-xs font-medium text-text-secondary">
            {items.length} items across {grouped.length} categories • Tap any item to edit photos, portions, veg/non-veg & serves
          </p>
        </div>
        <Button onClick={() => openNew()}>
          <Plus className="w-4 h-4" />
          <span>{t('menuMgr.addItem')}</span>
        </Button>
      </div>

      {isLoading ? (
        <PageLoader label="Loading menu items..." />
      ) : items.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            icon={UtensilsCrossed}
            message={t('empty.menu')}
            action={
              <Button onClick={() => openNew()}>
                <Plus className="w-4 h-4" />
                <span>{t('menuMgr.addItem')}</span>
              </Button>
            }
          />
          <div className="bg-surface border border-border rounded-card shadow-card p-4">
            <p className="text-xs font-bold text-text-muted mb-2.5">{t('menuMgr.quickAdd')}</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_ITEMS.map((qi) => (
                <button
                  key={qi.name}
                  type="button"
                  onClick={() => openNew(qi)}
                  className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-pill border border-border bg-surface-secondary text-xs font-bold text-text-primary hover:border-brand cursor-pointer"
                >
                  <span>{qi.emoji}</span>
                  <span>{qi.name}</span>
                  <span className="text-text-secondary tabular-nums">{formatRupees(qi.price)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, catItems]) => (
            <section key={category} className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-border pb-1.5">
                <h2 className="font-display text-base font-bold text-text-primary">{category}</h2>
                <span className="text-xs font-mono text-text-muted">{catItems.length}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {catItems.map((item) => (
                  <div
                    key={item._id}
                    className={`bg-surface border border-border rounded-card shadow-card overflow-hidden flex flex-col transition-colors hover:border-brand/40 ${
                      !item.isAvailable ? 'opacity-65 bg-surface-done' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="relative w-full h-36 bg-brand-tint border-b border-border flex items-center justify-center text-5xl overflow-hidden cursor-pointer group"
                      aria-label={`Edit ${item.name}`}
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      ) : (
                        <span aria-hidden="true">{item.emoji}</span>
                      )}
                      {item.isHidden ? (
                        <span className="absolute inset-0 bg-black/55 flex items-center justify-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-white">
                          <EyeOff className="w-4 h-4" />
                          <span>Hidden</span>
                        </span>
                      ) : !item.isAvailable ? (
                        <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-xs font-extrabold uppercase tracking-wider text-white">
                          Sold Out
                        </span>
                      ) : null}
                      {Array.isArray(item.variants) && item.variants.length > 0 && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-pill bg-surface/95 border border-border text-[10px] font-bold text-brand-strong shadow-card">
                          {item.variants.length} options
                        </span>
                      )}
                    </button>

                    <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(item)}
                        className="text-left space-y-1 cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <DietMark dietType={item.dietType} />
                            <p
                              className={`font-semibold text-sm text-text-primary truncate ${
                                !item.isAvailable ? 'line-through text-text-muted' : ''
                              }`}
                            >
                              {item.name}
                            </p>
                          </div>
                        </div>
                        <p className="text-base font-extrabold text-text-primary tabular-nums">
                          {formatItemPriceDisplay(item)}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-text-muted">
                          <StarRating value={item.ratingAvg || 0} count={item.ratingCount || 0} size="sm" />
                          {item.serves && (
                            <span className="inline-flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              Serves {item.serves}
                            </span>
                          )}
                        </div>
                      </button>

                      <div className="pt-2.5 border-t border-divider flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            toggleHideMutation.mutate({ id: item._id, isHidden: !item.isHidden })
                          }
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-bold cursor-pointer transition-colors ${
                            item.isHidden
                              ? 'bg-brand-soft border-brand/40 text-brand-strong hover:bg-brand/15'
                              : 'bg-surface border-border text-text-secondary hover:text-text-primary hover:border-border-strong'
                          }`}
                          title={item.isHidden ? 'Show dish on customer menu' : 'Hide dish from customer menu'}
                        >
                          {item.isHidden ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Show</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Hide</span>
                            </>
                          )}
                        </button>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[11px] font-bold ${
                              item.isAvailable ? 'text-success' : 'text-text-muted'
                            }`}
                          >
                            {item.isAvailable ? 'Available' : 'Sold out'}
                          </span>
                          <Switch
                            checked={item.isAvailable}
                            onChange={(checked) =>
                              toggleMutation.mutate({ id: item._id, isAvailable: checked })
                            }
                            label=""
                          />
                        </div>
                      </div>
                    </div>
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
        maxWidth="sm:max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div role="alert" className="p-3 rounded-md bg-danger-soft text-danger border border-danger/30 text-xs font-semibold">
              {formError}
            </div>
          )}

          <ImageUploadField
            label="Dish Photo"
            value={form.imageUrl}
            onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
            folder="items"
            aspect="square"
          />

          <div>
            <label htmlFor="item-name" className="block text-xs font-bold text-text-secondary mb-1.5">
              {t('menuMgr.name')}
            </label>
            <input
              id="item-name"
              type="text"
              required
              maxLength={40}
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="item-price" className="block text-xs font-bold text-text-secondary mb-1.5">
                {form.variants.length > 0 ? 'Base Price (auto)' : t('menuMgr.price')}
              </label>
              <input
                id="item-price"
                type="number"
                inputMode="numeric"
                required={form.variants.length === 0}
                disabled={form.variants.length > 0}
                min={1}
                max={9999}
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none disabled:opacity-60"
              />
            </div>

            <div>
              <label htmlFor="item-category" className="block text-xs font-bold text-text-secondary mb-1.5">
                {t('menuMgr.category')}
              </label>
              <input
                id="item-category"
                type="text"
                maxLength={20}
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="item-serves" className="block text-xs font-bold text-text-secondary mb-1.5">
                Sufficient for (people)
              </label>
              <input
                id="item-serves"
                type="text"
                maxLength={24}
                placeholder="e.g. 1 or 2-3"
                value={form.serves}
                onChange={(e) => setForm((f) => ({ ...f, serves: e.target.value }))}
                className="w-full min-h-[44px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
              />
            </div>
          </div>

          {/* Diet Type: Veg / Egg / Non-Veg / None */}
          <div>
            <span className="block text-xs font-bold text-text-secondary mb-1.5">
              Diet type
            </span>
            <div className="grid grid-cols-4 gap-2">
              {DIET_OPTIONS.map((opt) => {
                const active = form.dietType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, dietType: opt.id }))}
                    className={`min-h-[40px] px-2.5 rounded-md border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      active
                        ? 'bg-brand-soft border-brand text-brand-strong'
                        : 'bg-surface border-border text-text-secondary hover:border-brand/40'
                    }`}
                  >
                    {opt.id !== 'none' && <DietMark dietType={opt.id} />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Portions / Variants (Half Plate, Full Plate, etc.) */}
          <div className="p-3.5 rounded-card border border-border bg-background space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-text-primary">
                  Portions / Plate Sizes (Optional)
                </p>
                <p className="text-[11px] text-text-muted">
                  Set separate prices for Half Plate, Full Plate, Regular, Large, etc.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {form.variants.length === 0 && (
                  <button
                    type="button"
                    onClick={addHalfFullPreset}
                    className="px-2.5 py-1.5 rounded-md border border-brand/40 bg-brand-soft text-brand-strong text-[11px] font-bold cursor-pointer"
                  >
                    + Half / Full Plate
                  </button>
                )}
                <button
                  type="button"
                  onClick={addBlankVariant}
                  disabled={form.variants.length >= 6}
                  className="px-2.5 py-1.5 rounded-md border border-border bg-surface text-text-primary text-[11px] font-bold cursor-pointer disabled:opacity-40"
                >
                  + Add option
                </button>
              </div>
            </div>

            {form.variants.length > 0 && (
              <div className="space-y-2">
                {form.variants.map((v, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      placeholder="Half Plate"
                      value={v.label}
                      onChange={(e) => updateVariant(idx, 'label', e.target.value)}
                      className="flex-1 min-h-[40px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary focus:border-brand outline-none"
                    />
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={9999}
                      placeholder="₹"
                      value={v.price}
                      onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                      className="w-24 min-h-[40px] px-3 rounded-md border border-border bg-surface text-sm font-bold tabular-nums text-text-primary focus:border-brand outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeVariant(idx)}
                      aria-label="Remove option"
                      className="w-10 h-10 rounded-md border border-border bg-surface text-danger hover:bg-danger-soft inline-flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <span className="block text-xs font-bold text-text-secondary mb-1.5">
              Fallback {t('menuMgr.emoji')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, emoji: em }))}
                  className={`w-10 h-10 rounded-md text-lg inline-flex items-center justify-center border cursor-pointer transition-colors ${
                    form.emoji === em
                      ? 'bg-brand-soft border-brand'
                      : 'bg-surface-secondary border-border hover:border-brand/40'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            {form.id && (
              <Button
                variant="danger"
                onClick={() => deleteMutation.mutate(form.id)}
                loading={deleteMutation.isPending}
                aria-label={t('menuMgr.delete')}
              >
                {!deleteMutation.isPending && <Trash2 className="w-4 h-4" />}
              </Button>
            )}
            <Button type="submit" fullWidth size="lg" loading={saveMutation.isPending}>
              {saveMutation.isPending ? 'Saving...' : t('menuMgr.save')}
            </Button>
          </div>
        </form>
      </Sheet>

      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
