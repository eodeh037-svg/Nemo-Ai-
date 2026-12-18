import type { NextFunction, Request, Response } from 'express';

import { env } from '../config/env.js';

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = env.NODE_ENV === 'test' ? 1_000 : 20;
const entries = new Map<string, RateLimitEntry>();

export const authRateLimiter = (req: Request, res: Response, next: NextFunction): void => {
  const now = Date.now();

  for (const [key, entry] of entries) {
    if (entry.resetAt <= now) entries.delete(key);
  }

  const key = `${req.ip ?? 'unknown'}:${req.path}`;
  let entry = entries.get(key);

  if (!entry || entry.resetAt <= now) {
    entry = { count: 0, resetAt: now + WINDOW_MS };
    entries.set(key, entry);
  }

  entry.count += 1;

  res.setHeader('RateLimit-Limit', String(MAX_REQUESTS));
  res.setHeader('RateLimit-Remaining', String(Math.max(0, MAX_REQUESTS - entry.count)));
  res.setHeader('RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

  if (entry.count > MAX_REQUESTS) {
    res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
    res.status(429).json({
      success: false,
      message: 'Too many attempts. Try again later.',
    });
    return;
  }

  next();
};
