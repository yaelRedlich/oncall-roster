import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { healthRouter } from './routes/health.routes';
import { apiRouter } from './routes';
import { logger } from './utils/logger';

/**
 * Builds the Express app without starting it.
 * Keeping this separate from server.ts lets tests use the app directly.
 */
export function createApp() {
  const app = express();

  // The app runs behind a proxy (Vite in dev, nginx in Docker).
  // Trust the first hop so req.ip is the real client IP (needed for rate limiting).
  app.set('trust proxy', 1);

  // --- Security & parsing ---
  app.use(helmet());
  app.use(cors({ origin: env.CLIENT_ORIGIN, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  // --- Request logging (health checks are skipped to avoid noise) ---
  app.use(
    pinoHttp({
      logger,
      autoLogging: { ignore: (req) => req.url === '/health' },
    }),
  );

  // --- Routes ---
  app.use('/health', healthRouter);
  app.use('/api', apiRouter);

  // --- Errors (must be last) ---
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
