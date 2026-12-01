import { ORDER_EXPIRY_MS } from './constants';
import { calculateExpiresAt, isExpired } from './expiry';

describe('API-T27 FR-10-AC1/AC3 expiry boundary (Should)', () => {
  const createdAt = new Date('2026-11-25T00:00:00.000Z');
  const expiresAt = calculateExpiresAt(createdAt);

  it('calculates exactly thirty minutes without modifying createdAt', () => {
    expect(expiresAt.toISOString()).toBe('2026-11-25T00:30:00.000Z');
    expect(expiresAt.getTime() - createdAt.getTime()).toBe(ORDER_EXPIRY_MS);
    expect(createdAt.toISOString()).toBe('2026-11-25T00:00:00.000Z');
  });

  it('expires at the boundary, not one millisecond before', () => {
    const order = { status: 'PENDING' as const, expiresAt };
    expect(isExpired(order, new Date(expiresAt.getTime() - 1))).toBe(false);
    expect(isExpired(order, expiresAt)).toBe(true);
    expect(isExpired(order, new Date(expiresAt.getTime() + 1))).toBe(true);
  });

  it('does not expire an order after payment or cancellation', () => {
    const statuses = [
      'PAID',
      'PREPARING',
      'READY',
      'COMPLETED',
      'CANCELLED',
    ] as const;
    for (const status of statuses) {
      expect(isExpired({ status, expiresAt }, expiresAt)).toBe(false);
    }
  });

  it('rejects invalid timestamps', () => {
    expect(() => calculateExpiresAt(new Date(NaN))).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });
});
