import { PaymentMethod, PaymentSimulation } from '../../domain/constants';
import { DomainError } from '../../domain/errors';
import { validatePaymentMethod } from '../../domain/validation';
import { parseOrderUuid } from '../../orders/dto/create-order.dto';

export interface CreatePaymentInput {
  orderId: string;
  method: PaymentMethod;
  simulate?: PaymentSimulation;
}

function invalid(message: string): never {
  throw new DomainError('VALIDATION_ERROR', message);
}

// Sandbox proposal: one ASCII token, 1–128 chars; no commas or whitespace.
export function parseIdempotencyKey(value: unknown): string {
  if (typeof value !== 'string' || !/^[A-Za-z0-9._:-]{1,128}$/.test(value)) {
    return invalid('Idempotency-Key không hợp lệ.');
  }
  return value;
}

export function parseCreatePayment(
  body: unknown,
  allowSimulate: boolean,
): CreatePaymentInput {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return invalid('Dữ liệu thanh toán phải là JSON object.');
  }
  const data = body as Record<string, unknown>;
  if (
    Object.keys(data).some(
      (key) => !['orderId', 'method', 'simulate'].includes(key),
    )
  ) {
    return invalid('Dữ liệu chứa trường không được phép.');
  }
  const result: CreatePaymentInput = {
    orderId: parseOrderUuid(data.orderId),
    method: validatePaymentMethod(data.method),
  };
  // ADR-007 proposal: disabled simulation is ignored in both outcome and hash.
  if (allowSimulate && data.simulate !== undefined) {
    if (data.simulate !== 'SUCCESS' && data.simulate !== 'FAILED') {
      return invalid('Kết quả mô phỏng không hợp lệ.');
    }
    result.simulate = data.simulate;
  }
  return result;
}
