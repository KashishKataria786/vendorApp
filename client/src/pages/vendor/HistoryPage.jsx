import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { formatClockTime, getTodayIstDate } from '../../lib/time.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { Badge } from '../../components/ui/Badge.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';

export default function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const vendor = useAuthStore((s) => s.vendor);
  const { t } = useT(vendor?.language);

  const [date, setDate] = useState(searchParams.get('date') || getTodayIstDate());

  const { data, isLoading } = useQuery({
    queryKey: ['vendor-orders-history', date],
    queryFn: () => apiFetch(`/api/orders?date=${encodeURIComponent(date)}`, { auth: true }),
  });

  const orders = data?.orders || [];

  function handleDateChange(nextDate) {
    setDate(nextDate);
    setSearchParams({ date: nextDate });
  }

  function exportCsv() {
    const header = ['Token', 'Time', 'Items', 'Total', 'Payment', 'Status'];
    const rows = orders.map((o) => [
      o.tokenNumber,
      formatClockTime(o.createdAt),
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
        <h1 className="font-display text-2xl font-extrabold text-text-primary">
          {t('history.title')}
        </h1>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Date"
            value={date}
            onChange={(e) => handleDateChange(e.target.value)}
            className="min-h-[42px] px-3 rounded-md border border-border bg-surface text-sm text-text-primary font-semibold focus:border-brand outline-none"
          />
          {orders.length > 0 && (
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="w-4 h-4" />
              <span>{t('history.export')}</span>
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2.5">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-surface border border-border rounded-card p-8 text-center text-sm text-text-secondary">
          {t('empty.history')}
        </div>
      ) : (
        <div className="bg-surface border border-border rounded-card divide-y divide-divider">
          {orders.map((o) => (
            <div key={o._id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 bg-surface-secondary border border-border-strong font-display text-base font-extrabold tabular-nums text-text-primary rounded-md">
                    #{o.tokenNumber}
                  </span>
                  <span className="text-xs font-mono text-text-secondary">{formatClockTime(o.createdAt)}</span>
                  <Badge tone="neutral">{o.paymentMethod === 'upi' ? 'UPI' : 'Cash'}</Badge>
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
