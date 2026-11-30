import { DomainErrorCode } from './errors';

// Record buộc mọi mã lỗi nghiệp vụ có ánh xạ HTTP.
export const DOMAIN_HTTP_STATUS: Readonly<Record<DomainErrorCode, number>> =
  Object.freeze({
    VALIDATION_ERROR: 400,
    OUT_OF_STOCK: 409,
    INVALID_STATUS_TRANSITION: 409,
    ORDER_NOT_PAYABLE: 409,
    IDEMPOTENCY_KEY_REUSED: 422,
    PAYMENT_DECLINED: 402,
    PRODUCT_NOT_FOUND: 404,
    EMAIL_TAKEN: 409,
    INVALID_CREDENTIALS: 401,
    PROMOTION_INVALID: 422,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
  });
