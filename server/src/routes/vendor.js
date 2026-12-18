import { Router } from 'express';
import { z } from 'zod';
import QRCode from 'qrcode';
import { env } from '../config/env.js';
import { Vendor } from '../models/Vendor.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/error.js';

const router = Router();

const upiRegex = /^[\w.\-]{2,}@[a-zA-Z]{2,}$/;

const updateVendorSchema = z.object({
  stallName: z.string().trim().min(2).max(40).optional(),
  upiId: z
    .string()
    .trim()
    .refine((val) => val === '' || upiRegex.test(val), 'Enter a valid UPI ID (e.g. name@upi)')
    .optional(),
  isOpen: z.boolean().optional(),
  language: z.enum(['en', 'hi']).optional(),
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.vendorId);
    if (!vendor) {
      throw new AppError(404, 'NOT_FOUND', 'Vendor account not found.');
    }
    res.json({ vendor: vendor.toPublicProfile() });
  } catch (err) {
    next(err);
  }
});

router.patch('/me', requireAuth, validate({ body: updateVendorSchema }), async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.stallName !== undefined) updates.stallName = req.body.stallName;
    if (req.body.upiId !== undefined) updates.upiId = req.body.upiId;
    if (req.body.isOpen !== undefined) updates.isOpen = req.body.isOpen;
    if (req.body.language !== undefined) updates.language = req.body.language;

    const vendor = await Vendor.findByIdAndUpdate(req.vendorId, updates, { new: true });
    if (!vendor) {
      throw new AppError(404, 'NOT_FOUND', 'Vendor account not found.');
    }
    res.json({ vendor: vendor.toPublicProfile() });
  } catch (err) {
    next(err);
  }
});

router.get('/qr.png', requireAuth, async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.vendorId).select('slug');
    if (!vendor) {
      throw new AppError(404, 'NOT_FOUND', 'Vendor account not found.');
    }
    const base = env.clientUrl.replace(/\/$/, '');
    const menuUrl = `${base}/v/${vendor.slug}`;
    const pngBuffer = await QRCode.toBuffer(menuUrl, {
      type: 'png',
      width: 1024,
      margin: 2,
      color: {
        dark: '#16130E',
        light: '#FFFFFF',
      },
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${vendor.slug}-qr.png"`);
    res.send(pngBuffer);
  } catch (err) {
    next(err);
  }
});

export default router;
