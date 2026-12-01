import { createHash } from 'node:crypto';
import { PaymentMethod, PaymentSimulation } from './constants';
import { DomainError } from './errors';
import { validatePaymentMethod } from './validation';

export interface PaymentHashInput {
  orderId: string;
  method: PaymentMethod;
  simulate?: PaymentSimulation | null;
}

export interface IdempotencyRequest {
  userId: string;
  key: string;
  requestHash: string;
}

export interface StoredPayment<T> extends IdempotencyRequest {
  responseStatus: number;
  responseBody: T;
}

export type IdempotencyDecision<T> =
  { kind: 'NEW' } | { kind: 'REPLAY'; responseStatus: number; responseBody: T };

export function createPaymentRequestHash(input: PaymentHashInput): string {
  if (typeof input.orderId !== 'string' || input.orderId.trim() === '') {
    throw new DomainError('VALIDATION_ERROR', 'Thiếu mã đơn hàng.');
  }
  const method = validatePaymentMethod(input.method);
  const simulate = input.simulate ?? null;
  if (simulate !== null && simulate !== 'SUCCESS' && simulate !== 'FAILED') {
    throw new DomainError('VALIDATION_ERROR', 'Kết quả mô phỏng không hợp lệ.');
  }
  // Giữ thứ tự khóa cố định; không phụ thuộc thứ tự thuộc tính đầu vào.
  const canonical = JSON.stringify({
    orderId: input.orderId,
    method,
    simulate,
  });
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function decideIdempotency<T>(
  request: IdempotencyRequest,
  stored?: StoredPayment<T> | null,
): IdempotencyDecision<T> {
  if (
    !stored ||
    stored.userId !== request.userId ||
    stored.key !== request.key
  ) {
    return { kind: 'NEW' };
  }
  if (stored.requestHash !== request.requestHash) {
    throw new DomainError(
      'IDEMPOTENCY_KEY_REUSED',
      'Khóa idempotency đã được dùng với nội dung khác.',
    );
  }
  return {
    kind: 'REPLAY',
    responseStatus: stored.responseStatus,
    responseBody: stored.responseBody,
  };
}
