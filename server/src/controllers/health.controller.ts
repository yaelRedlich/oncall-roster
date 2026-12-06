import type { RequestHandler } from 'express';
import { pingDb } from '../db/connect';

/**
 * GET /health
 * 200 when the server is up and MongoDB answers a ping, 503 otherwise.
 * Used by Docker / load balancers to decide whether the instance is healthy.
 */
export const getHealth: RequestHandler = async (_req, res) => {
  const dbUp = await pingDb();

  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'error',
    db: dbUp ? 'up' : 'down',
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
};
