import type { NextFunction, Request, Response } from 'express';
import type { Clock } from '../lib/clock.js';
import { AppError } from '../domain/errors.js';

interface Window {
  count: number;
  startedAt: number;
}

/**
 * Allows `limit` requests per client address in each `windowMs`. Used on sign-up and log-in, so
 * one address can't flood them with automated requests. The per-email login throttle still
 * applies on top of this.
 *
 * Kept in memory, which suits a single API instance; several instances would need a shared store.
 */
export function rateLimit({ clock, limit, windowMs }: { clock: Clock; limit: number; windowMs: number }) {
  const windows = new Map<string, Window>();

  return (req: Request, _res: Response, next: NextFunction): void => {
    const now = clock.now().getTime();
    for (const [key, entry] of windows) if (now - entry.startedAt >= windowMs) windows.delete(key);

    const key = req.ip ?? 'unknown';
    const entry = windows.get(key) ?? { count: 0, startedAt: now };
    entry.count += 1;
    windows.set(key, entry);

    if (entry.count > limit) {
      const retryAfter = Math.ceil((entry.startedAt + windowMs - now) / 1000);
      next(
        new AppError(429, 'TOO_MANY_REQUESTS', 'Too many requests from your network. Wait a few minutes and try again.', undefined, {
          'Retry-After': String(retryAfter),
        }),
      );
      return;
    }
    next();
  };
}
