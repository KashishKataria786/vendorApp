import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { Vendor } from '../models/Vendor.js';
import { validate } from '../middleware/validate.js';
import { signVendorToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { AppError } from '../middleware/error.js';
import { makeUniqueSlug } from '../utils/slug.js';

const router = Router();

const phoneRegex = /^[6-9]\d{9}$/;

const registerSchema = z.object({
  stallName: z.string().trim().min(2, 'Stall name must be 2 to 40 characters').max(40),
  ownerName: z.string().trim().min(1, 'Owner name is required').max(40),
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  language: z.enum(['en', 'hi']).optional().default('hi'),
});

const loginSchema = z.object({
  phone: z.string().trim().regex(phoneRegex, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(1, 'Password is required'),
});

router.post('/register', authLimiter, validate({ body: registerSchema }), async (req, res, next) => {
  try {
    const { stallName, ownerName, phone, password, language } = req.body;
    const existing = await Vendor.findOne({ phone });
    if (existing) {
      throw new AppError(409, 'PHONE_EXISTS', 'An account with this phone number already exists. Sign in instead.');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const slug = makeUniqueSlug(stallName);

    const vendor = await Vendor.create({
      stallName,
      ownerName,
      phone,
      passwordHash,
      slug,
      language,
    });

    const token = signVendorToken(vendor._id);
    res.status(201).json({ token, vendor: vendor.toPublicProfile() });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const { phone, password } = req.body;
    const vendor = await Vendor.findOne({ phone });
    if (!vendor) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Wrong phone number or password.');
    }

    const ok = await bcrypt.compare(password, vendor.passwordHash);
    if (!ok) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Wrong phone number or password.');
    }

    const token = signVendorToken(vendor._id);
    res.json({ token, vendor: vendor.toPublicProfile() });
  } catch (err) {
    next(err);
  }
});

export default router;
