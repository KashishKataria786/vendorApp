import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { MenuItem } from '../models/MenuItem.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/error.js';

const router = Router();

const objectIdParam = z.object({
  id: z.string().refine((v) => mongoose.Types.ObjectId.isValid(v), 'Invalid item id'),
});

function isSafeHttpUrl(val) {
  if (val === '') return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const variantSchema = z.object({
  label: z.string().trim().min(1, 'Variant label is required').max(24),
  price: z.number().int().min(1, 'Variant price must be at least ₹1').max(9999),
});

const createItemSchema = z.object({
  name: z.string().trim().min(1, 'Item name is required').max(40),
  price: z.number().int().min(1, 'Price must be at least ₹1').max(9999),
  category: z.string().trim().min(1).max(20).optional().default('Menu'),
  emoji: z.string().trim().min(1).max(8).optional().default('🍽️'),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeHttpUrl, 'Enter a valid http/https image URL')
    .optional()
    .default(''),
  dietType: z.enum(['veg', 'non-veg', 'egg', 'none']).optional().default('veg'),
  serves: z.string().trim().max(24).optional().default(''),
  variants: z.array(variantSchema).max(6).optional().default([]),
  isAvailable: z.boolean().optional().default(true),
  isHidden: z.boolean().optional().default(false),
  sortOrder: z.number().int().optional(),
});

const updateItemSchema = z.object({
  name: z.string().trim().min(1).max(40).optional(),
  price: z.number().int().min(1).max(9999).optional(),
  category: z.string().trim().min(1).max(20).optional(),
  emoji: z.string().trim().min(1).max(8).optional(),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeHttpUrl, 'Enter a valid http/https image URL')
    .optional(),
  dietType: z.enum(['veg', 'non-veg', 'egg', 'none']).optional(),
  serves: z.string().trim().max(24).optional(),
  variants: z.array(variantSchema).max(6).optional(),
  isAvailable: z.boolean().optional(),
  isHidden: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const items = await MenuItem.find({ vendorId: req.vendorId }).sort({ sortOrder: 1, createdAt: 1 });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate({ body: createItemSchema }), async (req, res, next) => {
  try {
    let sortOrder = req.body.sortOrder;
    if (sortOrder === undefined) {
      const last = await MenuItem.findOne({ vendorId: req.vendorId }).sort({ sortOrder: -1 }).select('sortOrder');
      sortOrder = last ? last.sortOrder + 1 : 1;
    }

    const variants = req.body.variants || [];
    const basePrice = variants.length > 0 ? Math.min(...variants.map((v) => v.price)) : req.body.price;

    const item = await MenuItem.create({
      vendorId: req.vendorId,
      name: req.body.name,
      price: basePrice,
      category: req.body.category,
      emoji: req.body.emoji,
      imageUrl: req.body.imageUrl || '',
      dietType: req.body.dietType,
      serves: req.body.serves || '',
      variants,
      isAvailable: req.body.isAvailable,
      isHidden: req.body.isHidden,
      sortOrder,
    });

    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', validate({ params: objectIdParam, body: updateItemSchema }), async (req, res, next) => {
  try {
    const payload = { ...req.body };
    if (Array.isArray(payload.variants) && payload.variants.length > 0) {
      payload.price = Math.min(...payload.variants.map((v) => v.price));
    }

    const item = await MenuItem.findOneAndUpdate(
      { _id: req.params.id, vendorId: req.vendorId },
      payload,
      { new: true }
    );
    if (!item) {
      throw new AppError(404, 'NOT_FOUND', 'Menu item not found.');
    }
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', validate({ params: objectIdParam }), async (req, res, next) => {
  try {
    const item = await MenuItem.findOneAndDelete({ _id: req.params.id, vendorId: req.vendorId });
    if (!item) {
      throw new AppError(404, 'NOT_FOUND', 'Menu item not found.');
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
