import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { getIstDayKey } from '../utils/time.js';

export async function getTodayStats(vendorId, dayKey = getIstDayKey()) {
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const match = {
    vendorId: vendorObjectId,
    dayKey,
    status: { $ne: 'cancelled' },
  };

  const [summaryRows, topItems, byHour] = await Promise.all([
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

  const s = summaryRows[0];
  const orderCount = s?.orderCount || 0;
  const revenue = s?.revenue || 0;
  const avgOrderValue = orderCount > 0 ? Math.round(revenue / orderCount) : 0;
  const avgPrepMinutes =
    s?.avgPrepMs !== null && s?.avgPrepMs !== undefined
      ? Math.round((s.avgPrepMs / 60000) * 10) / 10
      : null;

  return {
    dayKey,
    orderCount,
    revenue,
    avgOrderValue,
    avgPrepMinutes,
    paymentSplit: {
      cash: s?.cash || 0,
      upi: s?.upi || 0,
    },
    topItems,
    byHour,
  };
}
