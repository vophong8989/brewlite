import { MAX_VND } from './constants';
import { DomainError } from './errors';
import { validateQuantity } from './validation';

export interface LinePricingInput {
  basePrice: number;
  extraPrice: number;
  toppingPrices: readonly number[];
  quantity: number;
}

export interface LinePrice {
  unitPrice: number;
  lineTotal: number;
}

export interface OrderTotals {
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
}

export function assertVnd(value: number): number {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_VND) {
    throw new DomainError(
      'VALIDATION_ERROR',
      'Số tiền VND phải là số nguyên không âm trong giới hạn Int.',
    );
  }
  return value === 0 ? 0 : value;
}

// Giá đầu vào phải được lấy từ danh mục sản phẩm phía server.
export function calculateLinePrice(input: LinePricingInput): LinePrice {
  const quantity = validateQuantity(input.quantity);
  let unitPrice = assertVnd(
    assertVnd(input.basePrice) + assertVnd(input.extraPrice),
  );
  for (const price of input.toppingPrices) {
    unitPrice = assertVnd(unitPrice + assertVnd(price));
  }
  return { unitPrice, lineTotal: assertVnd(unitPrice * quantity) };
}

export function calculateOrderTotals(
  lines: readonly LinePricingInput[],
  discountAmount = 0,
): OrderTotals {
  if (lines.length === 0) {
    throw new DomainError('VALIDATION_ERROR', 'Đơn hàng không được rỗng.');
  }
  let subtotal = 0;
  for (const line of lines) {
    subtotal = assertVnd(subtotal + calculateLinePrice(line).lineTotal);
  }
  const discount = assertVnd(discountAmount);
  if (discount > subtotal) {
    throw new DomainError('VALIDATION_ERROR', 'Giảm giá vượt tổng tiền món.');
  }
  return {
    subtotal,
    discountAmount: discount,
    totalAmount: subtotal - discount,
  };
}
