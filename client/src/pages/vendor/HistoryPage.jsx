import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { formatClockTime, getTodayIstDate } from '../../lib/time.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { PageLoader } from '../../components/ui/Spinner.jsx';

function shiftDayKey(dayKey, deltaDays) {
  const d = new Date(`${dayKey}T12:00:00.000+05:30`);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function formatReadableDate(dayKey, todayKey) {
  if (dayKey === todayKey) return 'Today';
  if (dayKey === shiftDayKey(todayKey, -1)) return 'Yesterday';
  const d = new Date(`${dayKey}T12:00:00.000+05:30`);
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export default function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const vendor = useAuthStore((s) => s.vendor);
  const { t } = useT(vendor?.language);

  const todayKey = getTodayIstDate();
  const [date, setDate] = useState(searchParams.get('date') || todayKey);

  const { data, isLoading } = useQuery({
    queryKey: ['vendor-orders-history', date],
    queryFn: () => apiFetch(`/api/orders?date=${encodeURIComponent(date)}`, { auth: true }),
  });

  const orders = data?.orders || [];
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + (o.total || 0), 0);

  const quickDates = [
    { key: todayKey, label: 'Today' },
    { key: shiftDayKey(todayKey, -1), label: 'Yesterday' },
    { key: shiftDayKey(todayKey, -2), label: formatReadableDate(shiftDayKey(todayKey, -2), todayKey).split(',')[0] },
    { key: shiftDayKey(todayKey, -3), label: formatReadableDate(shiftDayKey(todayKey, -3), todayKey).split(',')[0] },
  ];

  function handleDateChange(nextDate) {
    if (!nextDate) return;
    setDate(nextDate);
    setSearchParams({ date: nextDate });
  }

  function exportCsv() {
    const header = ['Token', 'Time', 'Customer', 'Phone', 'Items', 'Total', 'Payment', 'Status'];
    const rows = orders.map((o) => [
      o.tokenNumber,
      formatClockTime(o.createdAt),
      o.customerName || '',
      o.customerPhone || '',
      o.items.map((i) => `${i.qty} x ${i.name}`).join('; '),
      o.total,
      `${o.paymentMethod}/${o.paymentStatus}`,
      o.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nukkad-orders-${date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-divider">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-text-primary">
            {t('history.title')}
          </h1>
          <p className="text-xs font-medium text-text-secondary mt-0.5">
            {formatReadableDate(date, todayKey)} ({date}) • {orders.length} orders • {formatRupees(totalRevenue)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center border border-border rounded-md bg-surface overflow-hidden">
            <button
              type="button"
              onClick={() => handleDateChange(shiftDayKey(date, -1))}
              className="w-10 h-[42px] inline-flex items-center justify-center text-text-secondary hover:bg-surface-secondary cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative flex items-center border-x border-border px-2">
              <Calendar className="w-4 h-4 text-text-muted mr-1.5 shrink-0" />
              <input
                type="date"
                aria-label="Select date"
                max={todayKey}
                value={date}
                onChange={(e) => handleDateChange(e.target.value)}
                className="min-h-[40px] bg-transparent text-sm text-text-primary font-semibold outline-none"
              />
            </div>
            <button
              type="button"
              disabled={date >= todayKey}
              onClick={() => handleDateChange(shiftDayKey(date, 1))}
              className="w-10 h-[42px] inline-flex items-center justify-center text-text-secondary hover:bg-surface-secondary disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          {orders.length > 0 && (
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="w-4 h-4" />
              <span>{t('history.export')}</span>
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {quickDates.map((qd) => (
          <button
            key={qd.key}
            type="button"
            onClick={() => handleDateChange(qd.key)}
            className={`px-3 py-1.5 rounded-pill border text-xs font-bold cursor-pointer transition-colors ${
              date === qd.key
                ? 'bg-brand-soft border-brand text-brand-strong'
                : 'bg-surface border-border text-text-secondary hover:border-border-strong'
            }`}
          >
            {qd.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <PageLoader label="Loading order history..." />
      ) : orders.length === 0 ? (
        <div className="bg-surface border border-border rounded-card p-8 text-center text-sm text-text-secondary">
          {t('empty.history')}
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-card divide-y divide-divider">
          {orders.map((o) => (
            <div key={o._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-2 py-0.5 bg-surface-secondary border border-border-strong font-display text-base font-extrabold tabular-nums text-text-primary rounded-md">
                    #{o.tokenNumber}
                  </span>
                  <span className="text-xs font-mono text-text-secondary">{formatClockTime(o.createdAt)}</span>
                  <Badge tone="neutral">{o.paymentMethod === 'upi' ? 'UPI' : 'Cash'}</Badge>
                  {(o.customerName || o.customerPhone) && (
                    <span className="text-xs font-semibold text-text-primary">
                      {o.customerName}
                      {o.customerPhone ? ` • ${o.customerPhone}` : ''}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-text-secondary">
                  {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-bold text-base tabular-nums text-text-primary">{formatRupees(o.total)}</span>
                <Badge tone={o.status}>{t(`status.${o.status}`)}</Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
