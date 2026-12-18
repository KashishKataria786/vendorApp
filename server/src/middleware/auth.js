import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './error.js';

export function signVendorToken(vendorId) {
  return jwt.sign({ sub: String(vendorId) }, env.jwtSecret, { expiresIn: '7d' });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Sign in to continue.'));
  }
  const token = header.slice(7).trim();
  try {
    const payload = verifyToken(token);
    if (!payload?.sub) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Invalid session. Sign in again.'));
    }
    req.vendorId = payload.sub;
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHORIZED', 'Session expired. Sign in again.'));
  }
}
