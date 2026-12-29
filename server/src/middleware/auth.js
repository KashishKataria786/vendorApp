import jwt from 'jsonwebtoken';
import { verifyToken as verifyClerkToken } from '@clerk/express';
import { env } from '../config/env.js';
import { Vendor } from '../models/Vendor.js';
import { AppError } from './error.js';

export function signVendorToken(vendorId) {
  return jwt.sign({ sub: String(vendorId) }, env.jwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export async function resolveAuthToken(token) {
  // Try Clerk session token first when CLERK_SECRET_KEY is configured
  if (env.clerkSecretKey) {
    try {
      const clerkPayload = await verifyClerkToken(token, {
        secretKey: env.clerkSecretKey,
      });
      if (clerkPayload?.sub) {
        const vendor = await Vendor.findOne({ clerkUserId: clerkPayload.sub }).select('_id');
        return {
          clerkUserId: clerkPayload.sub,
          vendorId: vendor ? String(vendor._id) : null,
          source: 'clerk',
        };
      }
    } catch {
      // Fall through to legacy JWT check
    }
  }

  // Fallback to legacy local JWT (for demo/tests or when Clerk is not configured)
  const payload = verifyToken(token);
  if (!payload?.sub) {
    throw new Error('INVALID_TOKEN');
  }
  return {
    clerkUserId: null,
    vendorId: String(payload.sub),
    source: 'jwt',
  };
}

export async function requireClerkOrAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Sign in to continue.'));
  }
  const token = header.slice(7).trim();
  try {
    const identity = await resolveAuthToken(token);
    req.clerkUserId = identity.clerkUserId;
    req.vendorId = identity.vendorId;
    req.authSource = identity.source;
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Session expired. Sign in again.'));
  }
}

export async function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Sign in to continue.'));
  }
  const token = header.slice(7).trim();
  try {
    const identity = await resolveAuthToken(token);
    if (!identity.vendorId) {
      return next(
        new AppError(403, 'ONBOARDING_REQUIRED', 'Complete stall setup to continue.')
      );
    }
    req.clerkUserId = identity.clerkUserId;
    req.vendorId = identity.vendorId;
    req.authSource = identity.source;
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Session expired. Sign in again.'));
  }
}
