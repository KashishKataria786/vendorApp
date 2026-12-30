import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getIstDayKey } from '../utils/time.js';
import { updateOrderPayment, updateOrderStatus } from '../services/orderService.js';

const router = Router();

const objectIdParam = z.object({
  id: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid order id'),
});

const listQuerySchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional(),
  status: z.enum(['new', 'preparing', 'ready', 'done', 'cancelled', '']).optional(),
});

const statusBodySchema = z.object({
  status: z.enum(['new', 'preparing', 'ready', 'done', 'cancelled']),
});

const paymentBodySchema = z.object({
  paymentStatus: z.enum(['unpaid', 'paid']),
});

router.use(requireAuth);

router.get('/', validate({ query: listQuerySchema }), async (req, res, next) => {
  try {
    const dayKey = req.query.date || getIstDayKey();
    const filter = { vendorId: req.vendorId, dayKey };
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    res.json({ dayKey, orders });
  } catch (err) {
    next(err);
  }
});

function emitOrderEvents(req, order) {
  const io = req.app.get('io');
  if (!io) return;
  io.to(`vendor:${order.vendorId}`).emit('order:updated', order);
  io.to(`order:${order.publicId}`).emit('order:status', {
    publicId: order.publicId,
    tokenNumber: order.tokenNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    updatedAt: new Date().toISOString(),
  });
}

router.patch(
  '/:id/status',
  validate({ params: objectIdParam, body: statusBodySchema }),
  async (req, res, next) => {
    try {
      const order = await updateOrderStatus(req.vendorId, req.params.id, req.body.status);
      emitOrderEvents(req, order);
      res.json({ order });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id/payment',
  validate({ params: objectIdParam, body: paymentBodySchema }),
  async (req, res, next) => {
    try {
      const order = await updateOrderPayment(req.vendorId, req.params.id, req.body.paymentStatus);
      emitOrderEvents(req, order);
      res.json({ order });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
