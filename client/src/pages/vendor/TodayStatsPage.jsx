import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { StatTile } from '../../components/StatTile.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';

export default function TodayStatsPage() {
  const vendor = useAuthStore((s) => s.vendor);
  const { t } = useT(vendor?.language);

  const { data, isLoading } = useQuery({
    queryKey: ['vendor-stats-today'],
    queryFn: () => apiFetch('/api/stats/today', { auth: true }),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  const stats = data || {
    orderCount: 0,
    revenue: 0,
    avgOrderValue: 0,
    avgPrepMinutes: null,
    paymentSplit: { cash: 0, upi: 0 },
    topItems: [],
    byHour: [],
  };

  const maxItemQty = Math.max(1, ...stats.topItems.map((i) => i.qty));
  const maxHourOrders = Math.max(1, ...stats.byHour.map((h) => h.orders));
  const splitTotal = Math.max(1, stats.paymentSplit.cash + stats.paymentSplit.upi);
  const cashPct = Math.round((stats.paymentSplit.cash / splitTotal) * 100);
  const upiPct = 100 - cashPct;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="font-display text-[28px] leading-[34px]">{t('vendor.tabToday')}</h1>
        <Link
          to={`/dashboard/history?date=${stats.dayKey || ''}`}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-btn bg-paper border-2 border-ink text-sm font-bold"
        >
          <Calendar className="w-4 h-4" />
          <span>{t('stats.historyLink')}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatTile label={t('stats.orders')} value={stats.orderCount} />
        <StatTile label={t('stats.revenue')} value={formatRupees(stats.revenue)} />
        <StatTile label={t('stats.avgOrder')} value={formatRupees(stats.avgOrderValue)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-paper border border-line rounded-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">{t('stats.paymentSplit')}</h2>
            {stats.avgPrepMinutes !== null && (
              <span className="text-sm font-semibold text-muted">
                {t('stats.avgPrep')}: {t('stats.mins', { n: stats.avgPrepMinutes })}
              </span>
            )}
          </div>

          <div className="h-5 rounded-pill overflow-hidden border border-ink flex bg-chalk">
            <div
              style={{ width: `${cashPct}%` }}
              className="bg-shutter h-full"
              title={`Cash ${formatRupees(stats.paymentSplit.cash)}`}
            />
            <div
              style={{ width: `${upiPct}%` }}
              className="bg-signboard h-full"
              title={`UPI ${formatRupees(stats.paymentSplit.upi)}`}
            />
          </div>

          <div className="flex justify-between text-sm font-bold tabular-nums">
            <span>Cash: {formatRupees(stats.paymentSplit.cash)}</span>
            <span>UPI: {formatRupees(stats.paymentSplit.upi)}</span>
          </div>
        </section>

        <section className="bg-paper border border-line rounded-card p-4 space-y-3">
          <h2 className="font-bold text-base">{t('stats.topItems')}</h2>
          {stats.topItems.length === 0 ? (
            <p className="text-sm text-muted">—</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topItems.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between text-sm font-semibold">
                    <span>{item.name}</span>
                    <span className="tabular-nums">
                      {item.qty} ({formatRupees(item.revenue)})
                    </span>
                  </div>
                  <div className="h-2.5 rounded-pill bg-chalk overflow-hidden">
                    <div
                      style={{ width: `${Math.round((item.qty / maxItemQty) * 100)}%` }}
                      className="h-full bg-shutter rounded-pill"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="bg-paper border border-line rounded-card p-4 space-y-3">
        <h2 className="font-bold text-base">{t('stats.byHour')}</h2>
        {stats.byHour.length === 0 ? (
          <p className="text-sm text-muted">—</p>
        ) : (
          <div className="flex items-end gap-2 h-36 pt-4 overflow-x-auto">
            {stats.byHour.map((entry) => {
              const isPeak = entry.orders === maxHourOrders;
              const pct = Math.max(12, Math.round((entry.orders / maxHourOrders) * 100));
              return (
                <div key={entry.hour} className="flex-1 min-w-[32px] flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-xs font-bold tabular-nums">{entry.orders}</span>
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-btn border border-ink ${
                      isPeak ? 'bg-signboard' : 'bg-shutter-soft'
                    }`}
                  />
                  <span className="text-xs text-muted tabular-nums">{entry.hour}:00</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
