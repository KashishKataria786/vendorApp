import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { getIstDayKey } from '../utils/time.js';

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

async function runCoreAggregations(match) {
  const [summaryRows, topItems] = await Promise.all([
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          orderCount: { $sum: 1 },
          revenue: { $sum: '$total' },
          cash: {
            $sum: { $cond: [{ $eq: ['$paymentMethod', 'cash'] }, '$total', 0] },
          },
          upi: {
            $sum: { $cond: [{ $eq: ['$paymentMethod', 'upi'] }, '$total', 0] },
          },
          avgPrepMs: {
            $avg: {
              $cond: [
                { $ne: ['$readyAt', null] },
                { $subtract: ['$readyAt', '$createdAt'] },
                null,
              ],
            },
          },
        },
      },
    ]),
    Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.name',
          qty: { $sum: '$items.qty' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.qty'] } },
        },
      },
      { $sort: { qty: -1, revenue: -1 } },
      { $limit: 5 },
      {
        $project: {
          _id: 0,
          name: '$_id',
          qty: 1,
          revenue: 1,
        },
      },
    ]),
  ]);

  const s = summaryRows[0];
  const orderCount = s?.orderCount || 0;
  const revenue = s?.revenue || 0;
  const avgOrderValue = orderCount > 0 ? Math.round(revenue / orderCount) : 0;
  const avgPrepMinutes =
    s?.avgPrepMs !== null && s?.avgPrepMs !== undefined
      ? Math.round((s.avgPrepMs / 60000) * 10) / 10
      : null;

  return {
    orderCount,
    revenue,
    avgOrderValue,
    avgPrepMinutes,
    paymentSplit: {
      cash: s?.cash || 0,
      upi: s?.upi || 0,
    },
    topItems,
  };
}

export async function getTodayStats(vendorId, dayKey = getIstDayKey()) {
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const match = {
    vendorId: vendorObjectId,
    dayKey,
    status: { $ne: 'cancelled' },
  };

  const [core, byHour] = await Promise.all([
    runCoreAggregations(match),
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $hour: { date: '$createdAt', timezone: 'Asia/Kolkata' } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          hour: '$_id',
          orders: 1,
        },
      },
    ]),
  ]);

  return {
    dayKey,
    ...core,
    byHour,
  };
}

export async function getMonthlyStats(vendorId, monthKey = getIstDayKey().slice(0, 7)) {
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const match = {
    vendorId: vendorObjectId,
    dayKey: { $regex: `^${monthKey}-` },
    status: { $ne: 'cancelled' },
  };

  const [core, byDay] = await Promise.all([
    runCoreAggregations(match),
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$dayKey',
          orders: { $sum: 1 },
          revenue: { $sum: '$total' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          key: '$_id',
          orders: 1,
          revenue: 1,
        },
      },
    ]),
  ]);

  const breakdown = byDay.map((row) => ({
    key: row.key,
    label: row.key.slice(8, 10),
    orders: row.orders,
    revenue: row.revenue,
  }));

  return {
    period: 'monthly',
    month: monthKey,
    ...core,
    breakdown,
  };
}

export async function getYearlyStats(vendorId, yearKey = getIstDayKey().slice(0, 4)) {
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const match = {
    vendorId: vendorObjectId,
    dayKey: { $regex: `^${yearKey}-` },
    status: { $ne: 'cancelled' },
  };

  const [core, byMonth] = await Promise.all([
    runCoreAggregations(match),
    Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $substr: ['$dayKey', 0, 7] },
          orders: { $sum: 1 },
          revenue: { $sum: '$total' },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          key: '$_id',
          orders: 1,
          revenue: 1,
        },
      },
    ]),
  ]);

  const monthMap = new Map(byMonth.map((m) => [m.key, m]));
  const breakdown = MONTH_LABELS.map((label, idx) => {
    const mm = String(idx + 1).padStart(2, '0');
    const key = `${yearKey}-${mm}`;
    const found = monthMap.get(key);
    return {
      key,
      label,
      orders: found?.orders || 0,
      revenue: found?.revenue || 0,
    };
  });

  return {
    period: 'yearly',
    year: yearKey,
    ...core,
    breakdown,
  };
}
