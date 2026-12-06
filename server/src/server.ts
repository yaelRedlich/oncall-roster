import { createApp } from './app';
import { env } from './config/env';
import { connectDb, disconnectDb } from './db/connect';
import { logger } from './utils/logger';

const SHUTDOWN_TIMEOUT_MS = 10_000;

async function main(): Promise<void> {
  await connectDb(env.MONGO_URI);

  const app = createApp();

  const server = app.listen(env.PORT, (error?: Error) => {
    if (error) {
      logger.fatal({ err: error }, 'Failed to start HTTP server');
      process.exit(1);
    }
    logger.info(`Server listening on http://localhost:${env.PORT}`);
  });

  /**
   * Graceful shutdown: stop accepting new requests, let in-flight requests finish,
   * close the DB connection, then exit. Docker sends SIGTERM on `docker stop`.
   */
  const shutdown = (signal: NodeJS.Signals) => {
    logger.info({ signal }, 'Shutting down');

    server.close(() => {
      void disconnectDb().finally(() => process.exit(0));
    });

    // Force exit if something hangs
    setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err: unknown) => {
  logger.fatal({ err }, 'Failed to start server');
  process.exit(1);
});
