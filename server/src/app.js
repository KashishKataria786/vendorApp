import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import authRoutes from './routes/auth.js';
import vendorRoutes from './routes/vendor.js';
import menuRoutes from './routes/menu.js';
import ordersRoutes from './routes/orders.js';
import publicRoutes from './routes/public.js';
import statsRoutes from './routes/stats.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '10kb' }));

  if (env.nodeEnv === 'development') {
    app.use(morgan('dev'));
  }

  app.use('/api', generalLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/vendor', vendorRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/stats', statsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
