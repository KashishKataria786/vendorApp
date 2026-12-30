import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import QRCode from 'qrcode';
import { env } from '../config/env.js';
import { Vendor } from '../models/Vendor.js';
import { requireAuth, requireClerkOrAuth } from '../middleware/auth.js';
import { makeUniqueSlug } from '../utils/slug.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/error.js';
import { getCurrentWindowEnd, getShopAvailability } from '../utils/time.js';
import { emitVendorStatus } from '../services/shopScheduler.js';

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

const timeRegex = /^\d{2}:\d{2}$/;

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
  scheduleEnabled: z.boolean().optional(),
  openDays: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  openTime: z.string().trim().regex(timeRegex, 'Use HH:MM format').optional(),
  closeTime: z.string().trim().regex(timeRegex, 'Use HH:MM format').optional(),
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

const onboardingSchema = z.object({
  stallName: z.string().trim().min(2, 'Stall name must be 2 to 40 characters').max(40),
  ownerName: z.string().trim().min(1, 'Owner name is required').max(40),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  language: z.enum(['en', 'hi']).optional().default('hi'),
});

router.post(
  '/onboarding',
  requireClerkOrAuth,
  validate({ body: onboardingSchema }),
  async (req, res, next) => {
    try {
      if (!req.clerkUserId) {
        throw new AppError(400, 'CLERK_REQUIRED', 'Sign in with Clerk to complete onboarding.');
      }

      const existingByClerk = await Vendor.findOne({ clerkUserId: req.clerkUserId });
      if (existingByClerk) {
        return res.json({ vendor: existingByClerk.toPublicProfile() });
      }

      const { stallName, ownerName, phone, language } = req.body;
      const existingByPhone = await Vendor.findOne({ phone });
      if (existingByPhone) {
        throw new AppError(
          409,
          'PHONE_EXISTS',
          'A stall with this phone number already exists.'
        );
      }

      const vendor = await Vendor.create({
        clerkUserId: req.clerkUserId,
        stallName,
        ownerName,
        phone,
        passwordHash: '',
        slug: makeUniqueSlug(stallName),
        language,
      });

      return res.status(201).json({ vendor: vendor.toPublicProfile() });
    } catch (err) {
      return next(err);
    }
  }
);

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const vendor = await Vendor.findById(req.vendorId);
    if (!vendor) {
      throw new AppError(404, 'NOT_FOUND', 'Vendor account not found.');
    }
    if (vendor.scheduleEnabled) {
      const availability = getShopAvailability(vendor);
      if (Boolean(vendor.isOpen) !== availability.isOpenNow) {
        vendor.isOpen = availability.isOpenNow;
        await Vendor.updateOne(
          { _id: vendor._id },
          { $set: { isOpen: availability.isOpenNow } }
        );
      }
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
      'scheduleEnabled',
      'openDays',
      'openTime',
      'closeTime',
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

    const scheduleChanged =
      req.body.scheduleEnabled !== undefined ||
      req.body.openDays !== undefined ||
      req.body.openTime !== undefined ||
      req.body.closeTime !== undefined;

    if (scheduleChanged) {
      // Editing schedule clears any previous manual early-close override
      if (vendor.manualCloseUntil) {
        vendor.manualCloseUntil = null;
        await Vendor.updateOne(
          { _id: vendor._id },
          { $set: { manualCloseUntil: null } }
        );
      }
      if (vendor.scheduleEnabled) {
        const availability = getShopAvailability(vendor);
        if (Boolean(vendor.isOpen) !== availability.isOpenNow) {
          vendor.isOpen = availability.isOpenNow;
          await Vendor.updateOne(
            { _id: vendor._id },
            { $set: { isOpen: availability.isOpenNow } }
          );
        }
        emitVendorStatus(req.app.get('io'), vendor, availability);
      }
    } else if (req.body.isOpen !== undefined) {
      let nextManualCloseUntil = null;
      if (req.body.isOpen === false && vendor.scheduleEnabled) {
        nextManualCloseUntil = getCurrentWindowEnd(vendor);
      }
      vendor.manualCloseUntil = nextManualCloseUntil;
      await Vendor.updateOne(
        { _id: vendor._id },
        { $set: { manualCloseUntil: nextManualCloseUntil } }
      );
      const availability = getShopAvailability(vendor);
      emitVendorStatus(req.app.get('io'), vendor, availability);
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
          'UPLOAD_NOT_CONFIGURED',
          'Image upload is not configured on the server. Paste an image URL instead.'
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
