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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-[28px] leading-[34px]">{t('history.title')}</h1>
        <div className="flex items-center gap-2">
          <input
            type="date"
            aria-label="Date"
            value={date}
            onChange={(e) => handleDateChange(e.target.value)}
            className="min-h-[44px] px-3 rounded-btn border-2 border-ink bg-paper text-ink font-semibold"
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
        <div className="space-y-2">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-paper border border-line rounded-card p-6 text-center text-muted">
          {t('empty.history')}
        </div>
      ) : (
        <div className="space-y-2.5">
          {orders.map((o) => (
            <div key={o._id} className="bg-paper border border-line rounded-card p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="font-display text-2xl tabular-nums">#{o.tokenNumber}</span>
                  <span className="text-sm text-muted">{formatClockTime(o.createdAt)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold tabular-nums">{formatRupees(o.total)}</span>
                  <Badge tone={o.status}>{t(`status.${o.status}`)}</Badge>
                </div>
              </div>
              <p className="text-sm text-muted">
                {o.items.map((i) => `${i.qty} x ${i.name}`).join(', ')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
