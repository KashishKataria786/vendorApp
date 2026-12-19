import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Download } from 'lucide-react';
import { apiFetch } from '../../lib/api.js';
import { formatRupees } from '../../lib/money.js';
import { getTodayIstDate } from '../../lib/time.js';
import { useAuthStore } from '../../store/authStore.js';
import { useT } from '../../i18n/index.js';
import { StatTile } from '../../components/StatTile.jsx';
import { Button } from '../../components/ui/Button.jsx';
import { Skeleton } from '../../components/ui/Skeleton.jsx';

function downloadCsvFile(filename, rows) {
  const csv = rows
    .map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TodayStatsPage() {
  const vendor = useAuthStore((s) => s.vendor);
  const { t } = useT(vendor?.language);

  const today = getTodayIstDate();
  const [period, setPeriod] = useState('today');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));

  const queryPath =
    period === 'today'
      ? '/api/stats/today'
      : period === 'monthly'
        ? `/api/stats/monthly?month=${encodeURIComponent(month)}`
        : `/api/stats/yearly?year=${encodeURIComponent(year)}`;

  const { data, isLoading } = useQuery({
    queryKey: ['vendor-stats', period, period === 'monthly' ? month : period === 'yearly' ? year : today],
    queryFn: () => apiFetch(queryPath, { auth: true }),
  });

  const stats = data || {
    orderCount: 0,
    revenue: 0,
    avgOrderValue: 0,
    avgPrepMinutes: null,
    paymentSplit: { cash: 0, upi: 0 },
    topItems: [],
    byHour: [],
    breakdown: [],
  };

  const maxItemQty = Math.max(1, ...stats.topItems.map((i) => i.qty));
  const splitTotal = Math.max(1, stats.paymentSplit.cash + stats.paymentSplit.upi);
  const cashPct = Math.round((stats.paymentSplit.cash / splitTotal) * 100);
  const upiPct = 100 - cashPct;

  const chartSeries =
    period === 'today'
      ? (stats.byHour || []).map((h) => ({
          key: `${h.hour}:00`,
          label: `${h.hour}:00`,
          orders: h.orders,
          revenue: null,
        }))
      : (stats.breakdown || []).map((b) => ({
          key: b.key,
          label: b.label,
          orders: b.orders,
          revenue: b.revenue,
        }));

  const maxChartOrders = Math.max(1, ...chartSeries.map((c) => c.orders));

  function handleExportCsv() {
    const label =
      period === 'today' ? stats.dayKey || today : period === 'monthly' ? month : year;

    const rows = [
      ['Report', `${period.toUpperCase()} Analytics (${label})`],
      ['Total Orders', stats.orderCount],
      ['Total Revenue (INR)', stats.revenue],
      ['Average Order Value (INR)', stats.avgOrderValue],
      ['Average Prep Time (min)', stats.avgPrepMinutes ?? 'N/A'],
      ['Cash Revenue (INR)', stats.paymentSplit.cash],
      ['UPI Revenue (INR)', stats.paymentSplit.upi],
      [],
      period === 'today'
        ? ['Hour', 'Orders']
        : [period === 'monthly' ? 'Date' : 'Month', 'Orders', 'Revenue (INR)'],
      ...chartSeries.map((row) =>
        period === 'today' ? [row.label, row.orders] : [row.key, row.orders, row.revenue ?? 0]
      ),
      [],
      ['Top Items', 'Quantity', 'Revenue (INR)'],
      ...stats.topItems.map((it) => [it.name, it.qty, it.revenue]),
    ];

    downloadCsvFile(`nukkad-analytics-${period}-${label}.csv`, rows);
  }

  const currentYearNum = Number(today.slice(0, 4));
  const yearOptions = Array.from({ length: 5 }, (_, idx) => String(currentYearNum - idx));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-divider">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-text-primary">
            Analytics
          </h1>
          <p className="text-xs font-mono text-text-muted">
            {period === 'today'
              ? stats.dayKey || today
              : period === 'monthly'
                ? month
                : year}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-surface-secondary p-0.5 text-xs font-bold">
            {[
              { id: 'today', label: 'Today' },
              { id: 'monthly', label: 'Monthly' },
              { id: 'yearly', label: 'Yearly' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPeriod(tab.id)}
                className={`px-3 py-1.5 rounded-sm cursor-pointer transition-colors ${
                  period === tab.id
                    ? 'bg-brand text-text-on-brand'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {period === 'monthly' && (
            <input
              type="month"
              aria-label="Select month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="min-h-[38px] px-3 rounded-md border border-border bg-surface text-xs font-bold text-text-primary focus:border-brand outline-none"
            />
          )}

          {period === 'yearly' && (
            <select
              aria-label="Select year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="min-h-[38px] px-3 rounded-md border border-border bg-surface text-xs font-bold text-text-primary focus:border-brand outline-none"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}

          <Button variant="secondary" size="sm" onClick={handleExportCsv} disabled={isLoading}>
            <Download className="w-3.5 h-3.5" />
            <span>Download CSV</span>
          </Button>

          <Link
            to={`/dashboard/history?date=${stats.dayKey || today}`}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-md bg-surface border border-border hover:border-brand/50 text-xs font-bold text-text-primary"
          >
            <Calendar className="w-3.5 h-3.5 text-brand-strong" />
            <span>{t('stats.historyLink')}</span>
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-44 w-full" />
        </div>
      ) : (
        <>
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
                  <span className="w-2.5 h-2.5 bg-brand-strong inline-block rounded-sm" />
                  Cash: {formatRupees(stats.paymentSplit.cash)} ({cashPct}%)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-text-primary/25 inline-block rounded-sm" />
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
              {period === 'today'
                ? t('stats.byHour')
                : period === 'monthly'
                  ? `Daily orders (${month})`
                  : `Monthly orders (${year})`}
            </h2>
            {chartSeries.length === 0 ? (
              <p className="text-sm text-text-muted">—</p>
            ) : (
              <div className="flex items-end gap-2 h-44 pt-4 overflow-x-auto">
                {chartSeries.map((entry) => {
                  const isPeak = entry.orders > 0 && entry.orders === maxChartOrders;
                  const pct =
                    entry.orders > 0
                      ? Math.max(12, Math.round((entry.orders / maxChartOrders) * 100))
                      : 3;
                  return (
                    <div
                      key={entry.key}
                      className="flex-1 min-w-[36px] flex flex-col items-center gap-1 h-full justify-end"
                      title={
                        entry.revenue !== null
                          ? `${entry.key}: ${entry.orders} orders (${formatRupees(entry.revenue)})`
                          : `${entry.label}: ${entry.orders} orders`
                      }
                    >
                      <span className="text-[11px] font-bold tabular-nums text-text-primary">
                        {entry.orders}
                      </span>
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full rounded-t-sm border ${
                          isPeak
                            ? 'bg-brand-strong border-brand-strong'
                            : entry.orders > 0
                              ? 'bg-brand-soft border-brand'
                              : 'bg-surface-secondary border-border'
                        }`}
                      />
                      <span className="text-[11px] font-mono text-text-secondary tabular-nums">
                        {entry.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {period !== 'today' && chartSeries.length > 0 && (
            <section className="bg-surface border border-border rounded-card overflow-hidden">
              <div className="px-4 py-3 border-b border-divider">
                <h2 className="font-display font-bold text-xs uppercase tracking-wider text-text-primary">
                  {period === 'monthly' ? 'Daily Breakdown' : 'Monthly Breakdown'}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-surface-secondary text-xs uppercase text-text-secondary border-b border-border">
                    <tr>
                      <th className="px-4 py-2.5 font-bold">
                        {period === 'monthly' ? 'Date' : 'Month'}
                      </th>
                      <th className="px-4 py-2.5 font-bold text-right">Orders</th>
                      <th className="px-4 py-2.5 font-bold text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-divider">
                    {chartSeries.map((row) => (
                      <tr key={row.key}>
                        <td className="px-4 py-2.5 font-mono text-xs text-text-primary">
                          {row.key}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                          {row.orders}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold tabular-nums text-text-primary">
                          {formatRupees(row.revenue || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
