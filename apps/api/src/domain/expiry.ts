import { ORDER_EXPIRY_MS, OrderStatus } from './constants';
import { DomainError } from './errors';

export interface ExpirableOrder {
  status: OrderStatus;
  expiresAt: Date;
}

function timestamp(date: Date): number {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) {
    throw new DomainError('VALIDATION_ERROR', 'Thời gian không hợp lệ.');
  }
  return date.getTime();
}

export function calculateExpiresAt(createdAt: Date): Date {
  const expiresAt = new Date(timestamp(createdAt) + ORDER_EXPIRY_MS);
  timestamp(expiresAt);
  return expiresAt;
}

export function isExpired(order: ExpirableOrder, now: Date): boolean {
  const currentTime = timestamp(now);
  const expiryTime = timestamp(order.expiresAt);
  return order.status === 'PENDING' && currentTime >= expiryTime;
}
