import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { getTodayStats } from '../services/statsService.js';

const router = Router();

router.use(requireAuth);

router.get('/today', async (req, res, next) => {
  try {
    const stats = await getTodayStats(req.vendorId);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

export default router;
