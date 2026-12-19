import crypto from 'node:crypto';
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
const hexRegex = /^#[0-9a-fA-F]{6}$/;

const LOGO_ICONS = ['store', 'coffee', 'utensils', 'flame', 'zap', 'cup', 'chef', 'sparkles'];
const LOGO_TYPES = ['monogram', 'icon', 'url'];
const CUSTOMER_LAYOUTS = ['grid', 'list'];
const CARD_RADII = ['sharp', 'soft', 'pill'];

function isSafeHttpUrl(val) {
  if (val === '') return true;
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const updateVendorSchema = z.object({
  stallName: z.string().trim().min(2).max(40).optional(),
  ownerName: z.string().trim().min(1).max(40).optional(),
  tagline: z.string().trim().max(80).optional(),
  upiId: z
    .string()
    .trim()
    .refine((val) => val === '' || upiRegex.test(val), 'Enter a valid UPI ID (e.g. name@upi)')
    .optional(),
  isOpen: z.boolean().optional(),
  language: z.enum(['en', 'hi']).optional(),
  themePrimary: z.string().trim().regex(hexRegex, 'Use a 6-digit hex color like #FC8019').optional(),
  themeSurface: z.string().trim().regex(hexRegex, 'Use a 6-digit hex color like #FFF9F3').optional(),
  themeInk: z.string().trim().regex(hexRegex, 'Use a 6-digit hex color like #1C1917').optional(),
  themeSidebar: z.string().trim().regex(hexRegex, 'Use a 6-digit hex color like #181615').optional(),
  customerLayout: z.enum(CUSTOMER_LAYOUTS).optional(),
  cardRadius: z.enum(CARD_RADII).optional(),
  heroBannerUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeHttpUrl, 'Enter a valid http/https image URL')
    .optional(),
  logoType: z.enum(LOGO_TYPES).optional(),
  logoIcon: z.enum(LOGO_ICONS).optional(),
  logoText: z.string().trim().max(3).optional(),
  logoUrl: z
    .string()
    .trim()
    .max(500)
    .refine(isSafeHttpUrl, 'Enter a valid http/https image URL')
    .optional(),
});

const signatureBodySchema = z.object({
  folder: z.enum(['logos', 'banners', 'items']).optional().default('items'),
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
    const fields = [
      'stallName',
      'ownerName',
      'tagline',
      'upiId',
      'isOpen',
      'language',
      'themePrimary',
      'themeSurface',
      'themeInk',
      'themeSidebar',
      'customerLayout',
      'cardRadius',
      'heroBannerUrl',
      'logoType',
      'logoIcon',
      'logoText',
      'logoUrl',
    ];
    for (const key of fields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const vendor = await Vendor.findByIdAndUpdate(req.vendorId, updates, { new: true });
    if (!vendor) {
      throw new AppError(404, 'NOT_FOUND', 'Vendor account not found.');
    }
    res.json({ vendor: vendor.toPublicProfile() });
  } catch (err) {
    next(err);
  }
});

router.get('/upload-config', requireAuth, (_req, res) => {
  const signedConfigured = Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
  const unsignedConfigured = Boolean(env.cloudinaryCloudName && env.cloudinaryUploadPreset);
  res.json({
    configured: signedConfigured || unsignedConfigured,
    mode: signedConfigured ? 'signed' : unsignedConfigured ? 'unsigned' : 'none',
    cloudName: env.cloudinaryCloudName || '',
    uploadPreset: env.cloudinaryUploadPreset || '',
  });
});

router.post(
  '/upload-signature',
  requireAuth,
  validate({ body: signatureBodySchema }),
  (req, res, next) => {
    try {
      if (!env.cloudinaryCloudName || !env.cloudinaryApiKey || !env.cloudinaryApiSecret) {
        throw new AppError(
          400,
          'CLOUDINARY_NOT_CONFIGURED',
          'Cloudinary credentials are not set on the server. Paste an image URL or configure CLOUDINARY_* env vars.'
        );
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const folder = `nukkad/${req.vendorId}/${req.body.folder}`;
      const paramsToSign = `folder=${folder}&timestamp=${timestamp}${env.cloudinaryApiSecret}`;
      const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

      res.json({
        cloudName: env.cloudinaryCloudName,
        apiKey: env.cloudinaryApiKey,
        timestamp,
        folder,
        signature,
      });
    } catch (err) {
      next(err);
    }
  }
);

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
        dark: '#1C1917',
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
