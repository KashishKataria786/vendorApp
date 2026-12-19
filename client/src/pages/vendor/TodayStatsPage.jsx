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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-divider">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-text-primary">
            {t('vendor.tabToday')}
          </h1>
          <p className="text-xs font-mono text-text-muted">{stats.dayKey || ''}</p>
        </div>
        <Link
          to={`/dashboard/history?date=${stats.dayKey || ''}`}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-md bg-surface border border-border hover:border-brand/50 text-xs font-bold uppercase tracking-wider text-text-primary"
        >
          <Calendar className="w-3.5 h-3.5 text-brand-strong" />
          <span>{t('stats.historyLink')}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatTile label={t('stats.orders')} value={stats.orderCount} />
        <StatTile label={t('stats.revenue')} value={formatRupees(stats.revenue)} accent />
        <StatTile label={t('stats.avgOrder')} value={formatRupees(stats.avgOrderValue)} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-surface border border-border rounded-card p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-divider pb-2">
            <h2 className="font-display font-bold text-xs uppercase tracking-wider text-text-primary">
              {t('stats.paymentSplit')}
            </h2>
            {stats.avgPrepMinutes !== null && (
              <span className="text-xs font-bold text-text-secondary">
                {t('stats.avgPrep')}: {t('stats.mins', { n: stats.avgPrepMinutes })}
              </span>
            )}
          </div>

          <div className="h-5 rounded-pill overflow-hidden border border-border flex bg-surface-secondary">
            <div
              style={{ width: `${cashPct}%` }}
              className="bg-brand-strong h-full"
              title={`Cash ${formatRupees(stats.paymentSplit.cash)}`}
            />
            <div
              style={{ width: `${upiPct}%` }}
              className="bg-text-primary/25 h-full"
              title={`UPI ${formatRupees(stats.paymentSplit.upi)}`}
            />
          </div>

          <div className="flex justify-between text-xs font-bold uppercase tracking-wider tabular-nums text-text-primary">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-brand-strong inline-block" />
              Cash: {formatRupees(stats.paymentSplit.cash)} ({cashPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-text-primary/25 inline-block" />
              UPI: {formatRupees(stats.paymentSplit.upi)} ({upiPct}%)
            </span>
          </div>
        </section>

        <section className="bg-surface border border-border rounded-card p-4 space-y-3">
          <h2 className="font-display font-bold text-xs uppercase tracking-wider text-text-primary border-b border-divider pb-2">
            {t('stats.topItems')}
          </h2>
          {stats.topItems.length === 0 ? (
            <p className="text-sm text-text-muted">—</p>
          ) : (
            <div className="space-y-2.5">
              {stats.topItems.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-text-primary">
                    <span>{item.name}</span>
                    <span className="tabular-nums font-bold">
                      {item.qty} ({formatRupees(item.revenue)})
                    </span>
                  </div>
                  <div className="h-2.5 rounded-pill bg-surface-secondary border border-border overflow-hidden">
                    <div
                      style={{ width: `${Math.round((item.qty / maxItemQty) * 100)}%` }}
                      className="h-full bg-brand-strong"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="bg-surface border border-border rounded-card p-4 space-y-3">
        <h2 className="font-display font-bold text-xs uppercase tracking-wider text-text-primary border-b border-divider pb-2">
          {t('stats.byHour')}
        </h2>
        {stats.byHour.length === 0 ? (
          <p className="text-sm text-text-muted">—</p>
        ) : (
          <div className="flex items-end gap-2 h-40 pt-4 overflow-x-auto">
            {stats.byHour.map((entry) => {
              const isPeak = entry.orders === maxHourOrders;
              const pct = Math.max(12, Math.round((entry.orders / maxHourOrders) * 100));
              return (
                <div key={entry.hour} className="flex-1 min-w-[36px] flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[11px] font-bold tabular-nums text-text-primary">{entry.orders}</span>
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-sm border ${
                      isPeak ? 'bg-brand-strong border-border-strong' : 'bg-brand-soft border-brand'
                    }`}
                  />
                  <span className="text-[11px] font-mono text-text-secondary tabular-nums">{entry.hour}:00</span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
