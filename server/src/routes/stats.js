import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { getMonthlyStats, getTodayStats, getYearlyStats } from '../services/statsService.js';

const router = Router();

const monthQuerySchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM format').optional(),
});

const yearQuerySchema = z.object({
  year: z.string().regex(/^\d{4}$/, 'Use YYYY format').optional(),
});

router.use(requireAuth);

router.get('/today', async (req, res, next) => {
  try {
    const stats = await getTodayStats(req.vendorId);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

router.get('/monthly', validate({ query: monthQuerySchema }), async (req, res, next) => {
  try {
    const stats = await getMonthlyStats(req.vendorId, req.query.month);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

router.get('/yearly', validate({ query: yearQuerySchema }), async (req, res, next) => {
  try {
    const stats = await getYearlyStats(req.vendorId, req.query.year);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

export default router;
