export type DomainErrorCode =
  | 'VALIDATION_ERROR'
  | 'OUT_OF_STOCK'
  | 'INVALID_STATUS_TRANSITION'
  | 'ORDER_NOT_PAYABLE'
  | 'IDEMPOTENCY_KEY_REUSED'
  | 'PAYMENT_DECLINED'
  | 'PRODUCT_NOT_FOUND'
  | 'EMAIL_TAKEN'
  | 'INVALID_CREDENTIALS'
  | 'PROMOTION_INVALID'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN';

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}
