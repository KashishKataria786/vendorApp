import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { validate } from '../middleware/validate.js';
import { orderCreateLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../middleware/error.js';
import { createPublicOrder } from '../services/orderService.js';

const router = Router();

const slugParam = z.object({
  slug: z.string().trim().min(1).max(80),
});

const publicIdParam = z.object({
  publicId: z.string().trim().min(1).max(32),
});

const phoneRegex = /^[6-9]\d{9}$/;

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        menuItemId: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid item id'),
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Cart cannot be empty')
    .max(15, 'Maximum 15 items per order'),
  customerName: z.string().trim().max(30).optional().default(''),
  customerPhone: z
    .string()
    .trim()
    .refine((v) => v === '' || phoneRegex.test(v), 'Enter a valid 10-digit mobile number')
    .optional()
    .default(''),
  note: z.string().trim().max(140).optional().default(''),
  paymentMethod: z.enum(['cash', 'upi']),
});

router.get('/vendors/:slug', validate({ params: slugParam }), async (req, res, next) => {
  try {
    const vendor = await Vendor.findOne({ slug: req.params.slug.toLowerCase() });
    if (!vendor) {
      throw new AppError(404, 'NOT_FOUND', 'Stall not found.');
    }

    const items = await MenuItem.find({ vendorId: vendor._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .select('name price category emoji isAvailable sortOrder');

    res.json({
      vendor: {
        stallName: vendor.stallName,
        slug: vendor.slug,
        isOpen: vendor.isOpen,
        upiId: vendor.upiId || '',
        language: vendor.language,
      },
      items,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/vendors/:slug/orders',
  orderCreateLimiter,
  validate({ params: slugParam, body: createOrderSchema }),
  async (req, res, next) => {
    try {
      const { order } = await createPublicOrder(req.params.slug, req.body);

      const io = req.app.get('io');
      if (io) {
        io.to(`vendor:${order.vendorId}`).emit('order:new', order);
      }

      res.status(201).json({
        publicId: order.publicId,
        tokenNumber: order.tokenNumber,
        total: order.total,
        status: order.status,
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/orders/:publicId', validate({ params: publicIdParam }), async (req, res, next) => {
  try {
    const order = await Order.findOne({ publicId: req.params.publicId });
    if (!order) {
      throw new AppError(404, 'NOT_FOUND', 'Order not found.');
    }

    const vendor = await Vendor.findById(order.vendorId).select('stallName slug upiId language');

    res.json({
      order: {
        publicId: order.publicId,
        tokenNumber: order.tokenNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        items: order.items,
        total: order.total,
        stallName: vendor?.stallName || '',
        slug: vendor?.slug || '',
        upiId: vendor?.upiId || '',
        language: vendor?.language || 'hi',
        createdAt: order.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
