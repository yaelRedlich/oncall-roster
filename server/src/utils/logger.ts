import { pino } from 'pino';
import { env } from '../config/env';

/**
 * Application logger.
 * - Production: structured JSON lines (easy to ship to a log system).
 * - Development: human-readable, colorized output via pino-pretty.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
  ...(env.NODE_ENV === 'development' && {
    transport: {
      target: 'pino-pretty',
      options: { colorize: true, translateTime: 'SYS:HH:MM:ss' },
    },
  }),
});
