import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { Review } from '../models/Review.js';
import { validate } from '../middleware/validate.js';
import { orderCreateLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../middleware/error.js';
import { createPublicOrder } from '../services/orderService.js';
import { getShopAvailability } from '../utils/time.js';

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
  customerName: z.string().trim().min(1, 'Name is required to place an order').max(30),
  customerPhone: z
    .string()
    .trim()
    .regex(phoneRegex, 'Enter a valid 10-digit mobile number'),
  note: z.string().trim().max(140).optional().default(''),
  paymentMethod: z.enum(['cash', 'upi']),
});

function pickPublicVendor(vendor) {
  const availability = getShopAvailability(vendor);
  return {
    stallName: vendor.stallName,
    slug: vendor.slug,
    tagline: vendor.tagline || '',
    isOpen: availability.isOpenNow,
    manualIsOpen: vendor.isOpen,
    isScheduledClosed: availability.isScheduledClosed,
    scheduleEnabled: availability.scheduleEnabled,
    openDays: availability.openDays,
    openTime: availability.openTime,
    closeTime: availability.closeTime,
    nextOpenLabel: availability.nextOpenLabel,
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
    const items = await MenuItem.find({
      vendorId: { $in: vendorIds },
      isAvailable: true,
      isHidden: { $ne: true },
    })
      .sort({ sortOrder: 1 })
      .select('vendorId name price category emoji imageUrl');

    const itemsByVendor = new Map();
    for (const item of items) {
      const key = String(item.vendorId);
      if (!itemsByVendor.has(key)) itemsByVendor.set(key, []);
      itemsByVendor.get(key).push(item);
    }

    res.json({
      vendors: vendors
        .map((v) => {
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
        })
        .sort((a, b) => Number(Boolean(b.isOpen)) - Number(Boolean(a.isOpen))),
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

    const items = await MenuItem.find({ vendorId: vendor._id, isHidden: { $ne: true } })
      .sort({ sortOrder: 1, createdAt: 1 })
      .select('name price category emoji imageUrl dietType serves variants ratingAvg ratingCount isAvailable sortOrder');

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

    const [vendor, ordersAhead, prepRows] = await Promise.all([
      Vendor.findById(order.vendorId),
      ['new', 'preparing'].includes(order.status)
        ? Order.countDocuments({
            vendorId: order.vendorId,
            dayKey: order.dayKey,
            status: { $in: ['new', 'preparing'] },
            tokenNumber: { $lt: order.tokenNumber },
          })
        : Promise.resolve(0),
      ['new', 'preparing'].includes(order.status)
        ? Order.aggregate([
            {
              $match: {
                vendorId: order.vendorId,
                dayKey: order.dayKey,
                readyAt: { $ne: null },
                status: { $ne: 'cancelled' },
              },
            },
            {
              $group: {
                _id: null,
                avgPrepMs: { $avg: { $subtract: ['$readyAt', '$createdAt'] } },
              },
            },
          ])
        : Promise.resolve([]),
    ]);

    let estimatedMinutes = null;
    if (['new', 'preparing'].includes(order.status)) {
      const avgPrepMin = prepRows[0]?.avgPrepMs
        ? Math.max(2, Math.round(prepRows[0].avgPrepMs / 60000))
        : 5;
      const elapsedMin = Math.floor((Date.now() - new Date(order.createdAt).getTime()) / 60000);
      const baseWait = order.status === 'preparing' ? Math.max(1, avgPrepMin - elapsedMin) : avgPrepMin;
      estimatedMinutes = Math.max(1, Math.round(baseWait + ordersAhead * Math.max(1, Math.round(avgPrepMin * 0.4))));
    }

    res.json({
      order: {
        publicId: order.publicId,
        tokenNumber: order.tokenNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        items: order.items,
        total: order.total,
        ordersAhead: ['new', 'preparing'].includes(order.status) ? ordersAhead : 0,
        estimatedMinutes,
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

const itemIdParam = z.object({
  menuItemId: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid item id'),
});

const createReviewSchema = z.object({
  rating: z.number().int().min(1, 'Select 1 to 5 stars').max(5),
  customerName: z.string().trim().max(30).optional().default(''),
  comment: z.string().trim().max(240).optional().default(''),
  orderPublicId: z.string().trim().max(32).optional().default(''),
});

router.get('/items/:menuItemId/reviews', validate({ params: itemIdParam }), async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.menuItemId).select(
      'name emoji ratingAvg ratingCount'
    );
    if (!item) {
      throw new AppError(404, 'NOT_FOUND', 'Dish not found.');
    }

    const reviews = await Review.find({ menuItemId: item._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .select('customerName rating comment createdAt');

    res.json({
      item: {
        _id: item._id,
        name: item.name,
        emoji: item.emoji,
        ratingAvg: item.ratingAvg || 0,
        ratingCount: item.ratingCount || 0,
      },
      ratingAvg: item.ratingAvg || 0,
      ratingCount: item.ratingCount || 0,
      reviews,
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/items/:menuItemId/reviews',
  validate({ params: itemIdParam, body: createReviewSchema }),
  async (req, res, next) => {
    try {
      const item = await MenuItem.findById(req.params.menuItemId).select('vendorId name');
      if (!item) {
        throw new AppError(404, 'NOT_FOUND', 'Dish not found.');
      }

      const review = await Review.create({
        vendorId: item.vendorId,
        menuItemId: item._id,
        orderPublicId: req.body.orderPublicId || '',
        customerName: req.body.customerName || 'Guest',
        rating: req.body.rating,
        comment: req.body.comment || '',
      });

      const stats = await Review.aggregate([
        { $match: { menuItemId: item._id } },
        {
          $group: {
            _id: null,
            avg: { $avg: '$rating' },
            count: { $sum: 1 },
          },
        },
      ]);

      const ratingAvg = stats[0] ? Math.round(stats[0].avg * 10) / 10 : 0;
      const ratingCount = stats[0]?.count || 0;

      await MenuItem.findByIdAndUpdate(item._id, { ratingAvg, ratingCount });

      res.status(201).json({
        review: {
          _id: review._id,
          customerName: review.customerName,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt,
        },
        ratingAvg,
        ratingCount,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
