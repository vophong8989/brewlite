import type { Request, Response } from 'express';
import { createAuthRateLimiter, securityHeaders } from './http-security';

function call(
  middleware: ReturnType<typeof createAuthRateLimiter>,
  path = '/auth/login',
  ip = '127.0.0.1',
  method = 'POST',
) {
  const req = {
    path,
    method,
    socket: { remoteAddress: ip },
    headers: { 'x-forwarded-for': '203.0.113.7' },
  } as unknown as Request;
  const response = { setHeader: jest.fn(), status: jest.fn(), json: jest.fn() };
  response.status.mockReturnValue(response);
  const next = jest.fn();
  middleware(req, response as unknown as Response, next);
  return { response, next };
}

describe('SEC HTTP security middleware', () => {
  it('limits login, handles case and trailing slash, and returns 429', () => {
    const limiter = createAuthRateLimiter({ loginLimit: 2, now: () => 0 });
    expect(call(limiter).next).toHaveBeenCalledTimes(1);
    expect(call(limiter, '/AUTH/LOGIN/').next).toHaveBeenCalledTimes(1);
    const { response, next } = call(limiter);
    expect(next).not.toHaveBeenCalled();
    expect(response.status).toHaveBeenCalledWith(429);
    expect(response.setHeader).toHaveBeenCalledWith('Retry-After', '60');
    expect(response.json).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'RATE_LIMITED' }),
    );
  });
  it('allows a different socket IP and separate register quota', () => {
    const limiter = createAuthRateLimiter({
      loginLimit: 1,
      registerLimit: 1,
      now: () => 0,
    });
    call(limiter);
    expect(call(limiter, '/auth/login', '127.0.0.2').next).toHaveBeenCalled();
    expect(call(limiter, '/auth/register').next).toHaveBeenCalled();
    expect(
      call(limiter, '/auth/register').response.status,
    ).toHaveBeenCalledWith(429);
  });
  it('resets quota at window expiry', () => {
    let now = 0;
    const limiter = createAuthRateLimiter({ loginLimit: 1, now: () => now });
    call(limiter);
    now = 59999;
    expect(call(limiter).response.status).toHaveBeenCalledWith(429);
    now = 60000;
    expect(call(limiter).next).toHaveBeenCalled();
  });
  it('bounds key storage and reclaims expired entries', () => {
    let now = 0;
    const limiter = createAuthRateLimiter({ maxKeys: 1, now: () => now });
    call(limiter);
    expect(
      call(limiter, '/auth/login', '127.0.0.2').response.status,
    ).toHaveBeenCalledWith(429);
    now = 60000;
    expect(call(limiter, '/auth/login', '127.0.0.2').next).toHaveBeenCalled();
  });
  it('does not limit preflight or other endpoints', () => {
    const limiter = createAuthRateLimiter({ loginLimit: 1, now: () => 0 });
    call(limiter);
    expect(
      call(limiter, '/auth/login', '127.0.0.1', 'OPTIONS').next,
    ).toHaveBeenCalled();
    expect(call(limiter, '/health').next).toHaveBeenCalled();
  });
  it('sets security headers and prevents caching auth responses', () => {
    const { response, next } = call(securityHeaders);
    expect(next).toHaveBeenCalled();
    expect(response.setHeader).toHaveBeenCalledWith(
      'X-Content-Type-Options',
      'nosniff',
    );
    expect(response.setHeader).toHaveBeenCalledWith('X-Frame-Options', 'DENY');
    expect(response.setHeader).toHaveBeenCalledWith(
      'Referrer-Policy',
      'no-referrer',
    );
    expect(response.setHeader).toHaveBeenCalledWith(
      'Cache-Control',
      'no-store',
    );
    expect(
      call(securityHeaders, '/products').response.setHeader,
    ).not.toHaveBeenCalledWith('Cache-Control', 'no-store');
  });
});
