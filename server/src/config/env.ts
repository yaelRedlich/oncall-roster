import 'dotenv/config';
import { z } from 'zod';

/**
 * Single source of truth for configuration.
 * All environment variables are read and validated here, once, at startup.
 * If anything is missing or invalid the process exits immediately (fail fast)
 * instead of failing later in some unrelated request.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN_HOURS: z.coerce.number().int().positive().default(8),
  CLIENT_ORIGIN: z.url().default('http://localhost:5173'),
  COOKIE_SECURE: z.stringbool().optional(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // The logger depends on this config, so plain console output is used here.
  console.error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  process.exit(1);
}

export const env = parsed.data;

export const isProduction = env.NODE_ENV === 'production';

/** Send the auth cookie over HTTPS only. Defaults to true in production. */
export const isCookieSecure = env.COOKIE_SECURE ?? isProduction;
