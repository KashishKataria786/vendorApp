import rateLimit from 'express-rate-limit';

function makeHandler(message) {
  return (_req, res) => {
    res.status(429).json({
      error: { code: 'RATE_LIMITED', message },
    });
  };
}

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_TEST !== 'true',
  handler: makeHandler('Too many login attempts. Wait 15 minutes and try again.'),
});

export const orderCreateLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${req.params.slug || ''}`,
  skip: () => process.env.NODE_ENV === 'test' && process.env.ENABLE_RATE_LIMIT_TEST !== 'true',
  handler: makeHandler('Too many orders from this device. Wait a few minutes and try again.'),
});

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: makeHandler('Too many requests. Slow down and try again.'),
});
