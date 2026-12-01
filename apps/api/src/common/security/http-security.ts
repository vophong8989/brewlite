import { INestApplication } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

interface RateLimits {
  loginLimit: number;
  registerLimit: number;
  windowMs: number;
  maxKeys: number;
  now: () => number;
}

const defaults: RateLimits = {
  loginLimit: 10,
  registerLimit: 5,
  windowMs: 60_000,
  maxKeys: 10_000,
  now: () => performance.now(),
};

// Per process, fixed window, per socket IP and route. No account/body storage.
export function createAuthRateLimiter(overrides: Partial<RateLimits> = {}) {
  const options = { ...defaults, ...overrides };
  const buckets = new Map<string, { count: number; until: number }>();
  let nextSweep = 0;

  return (req: Request, res: Response, next: NextFunction): void => {
    const route = /^\/auth\/(login|register)\/?$/i.exec(req.path);
    if (req.method !== 'POST' || !route) {
      next();
      return;
    }
    const action = route[1].toLowerCase();
    const now = options.now();
    if (now >= nextSweep) {
      for (const [key, bucket] of buckets) {
        if (bucket.until <= now) buckets.delete(key);
      }
      nextSweep = now + options.windowMs;
    }
    // Do not trust user-controlled X-Forwarded-For. Edge proxy limits are separate.
    const key = `${action}:${req.socket.remoteAddress ?? 'unknown'}`;
    let bucket = buckets.get(key);
    if (bucket && bucket.until <= now) {
      buckets.delete(key);
      bucket = undefined;
    }
    const limit =
      action === 'login' ? options.loginLimit : options.registerLimit;
    if (!bucket && buckets.size < options.maxKeys) {
      bucket = { count: 0, until: now + options.windowMs };
      buckets.set(key, bucket);
    }
    if (!bucket || bucket.count >= limit) {
      const seconds = Math.max(
        1,
        Math.ceil(((bucket?.until ?? nextSweep) - now) / 1000),
      );
      res.setHeader('Retry-After', String(seconds));
      res.status(429).json({
        statusCode: 429,
        error: 'Too Many Requests',
        message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    bucket.count++;
    next();
  };
}

export function securityHeaders(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (/^\/(auth|orders|payments|staff\/orders)(?:\/|$)/i.test(req.path)) {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
}

export function installHttpSecurity(
  app: INestApplication,
  overrides: Partial<RateLimits> = {},
): void {
  // Express adapter is the backend's existing platform. No new dependency.
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.use(securityHeaders);
  app.use(createAuthRateLimiter(overrides));
}
