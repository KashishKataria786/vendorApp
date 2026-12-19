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
        variantLabel: z.string().trim().max(24).optional().default(''),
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

function pickPublicVendor(vendor) {
  return {
    stallName: vendor.stallName,
    slug: vendor.slug,
    tagline: vendor.tagline || '',
    isOpen: vendor.isOpen,
    upiId: vendor.upiId || '',
    language: vendor.language,
    themePrimary: vendor.themePrimary || '#FC8019',
    themeSurface: vendor.themeSurface || '#FFF9F3',
    themeInk: vendor.themeInk || '#1C1917',
    themeSidebar: vendor.themeSidebar || '#181615',
    customerLayout: vendor.customerLayout || 'grid',
    cardRadius: vendor.cardRadius || 'soft',
    heroBannerUrl: vendor.heroBannerUrl || '',
    logoType: vendor.logoType || 'monogram',
    logoIcon: vendor.logoIcon || 'store',
    logoText: vendor.logoText || '',
    logoUrl: vendor.logoUrl || '',
  };
}

router.get('/vendors', async (_req, res, next) => {
  try {
    const vendors = await Vendor.find({})
      .sort({ isOpen: -1, createdAt: 1 })
      .limit(24);

    const vendorIds = vendors.map((v) => v._id);
    const items = await MenuItem.find({ vendorId: { $in: vendorIds }, isAvailable: true })
      .sort({ sortOrder: 1 })
      .select('vendorId name price category emoji imageUrl');

    const itemsByVendor = new Map();
    for (const item of items) {
      const key = String(item.vendorId);
      if (!itemsByVendor.has(key)) itemsByVendor.set(key, []);
      itemsByVendor.get(key).push(item);
    }

    res.json({
      vendors: vendors.map((v) => {
        const vItems = itemsByVendor.get(String(v._id)) || [];
        const categories = Array.from(new Set(vItems.map((i) => i.category || 'Menu')));
        const coverImage =
          v.heroBannerUrl || vItems.find((i) => i.imageUrl)?.imageUrl || '';
        return {
          ...pickPublicVendor(v),
          itemCount: vItems.length,
          categories,
          coverImage,
          sampleItems: vItems.slice(0, 3).map((i) => ({
            name: i.name,
            price: i.price,
            emoji: i.emoji,
            imageUrl: i.imageUrl || '',
          })),
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/vendors/:slug', validate({ params: slugParam }), async (req, res, next) => {
  try {
    const vendor = await Vendor.findOne({ slug: req.params.slug.toLowerCase() });
    if (!vendor) {
      throw new AppError(404, 'NOT_FOUND', 'Stall not found.');
    }

    const items = await MenuItem.find({ vendorId: vendor._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .select('name price category emoji imageUrl dietType serves variants isAvailable sortOrder');

    res.json({
      vendor: pickPublicVendor(vendor),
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

    const vendor = await Vendor.findById(order.vendorId);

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
        themePrimary: vendor?.themePrimary || '#FC8019',
        themeSurface: vendor?.themeSurface || '#FFF9F3',
        themeInk: vendor?.themeInk || '#1C1917',
        themeSidebar: vendor?.themeSidebar || '#181615',
        customerLayout: vendor?.customerLayout || 'grid',
        cardRadius: vendor?.cardRadius || 'soft',
        heroBannerUrl: vendor?.heroBannerUrl || '',
        logoType: vendor?.logoType || 'monogram',
        logoIcon: vendor?.logoIcon || 'store',
        logoText: vendor?.logoText || '',
        logoUrl: vendor?.logoUrl || '',
        createdAt: order.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
