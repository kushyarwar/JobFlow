import { Request, Response, NextFunction } from 'express';
import { env } from '../config/env';

/**
 * API key auth middleware. Reads the key from:
 *   x-api-key header  OR  Authorization: Bearer <key>
 *
 * Disabled when API_KEY env var is empty (useful for tests / local dev without auth).
 */
export function apiKeyAuth(req: Request, res: Response, next: NextFunction): void {
  // If no key is configured, auth is disabled — allow all requests
  if (!env.API_KEY) {
    next();
    return;
  }

  const fromHeader = req.headers['x-api-key'] as string | undefined;
  const fromBearer = (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '');
  const provided = fromHeader || fromBearer;

  if (!provided || provided !== env.API_KEY) {
    res.status(401).json({ error: 'Unauthorized', code: 'INVALID_API_KEY' });
    return;
  }

  next();
}
