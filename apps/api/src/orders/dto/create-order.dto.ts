import { Size } from '../../domain/constants';
import { DomainError } from '../../domain/errors';
import {
  validateNote,
  validateQuantity,
  validateSize,
} from '../../domain/validation';

export interface OrderLineInput {
  productId: string;
  size: Size;
  quantity: number;
  toppingIds: string[];
  note?: string;
}

export interface CreateOrderInput {
  items: OrderLineInput[];
}

// Giới hạn bảo vệ tài nguyên đề xuất cho bản thử nghiệm; cần nhóm duyệt.
export const MAX_ORDER_LINES = 100;
export const MAX_LINE_TOPPINGS = 20;

function invalid(message: string): never {
  throw new DomainError('VALIDATION_ERROR', message);
}

function object(
  value: unknown,
  keys: readonly string[],
): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return invalid('Dữ liệu phải là JSON object.');
  }
  const result = value as Record<string, unknown>;
  if (Object.keys(result).some((key) => !keys.includes(key))) {
    return invalid('Dữ liệu chứa trường không được phép.');
  }
  return result;
}

export function parseOrderUuid(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  ) {
    return invalid('ID không đúng định dạng UUID.');
  }
  return value.toLowerCase();
}

export function parseCreateOrder(body: unknown): CreateOrderInput {
  const root = object(body, ['items']);
  if (
    !Array.isArray(root.items) ||
    root.items.length === 0 ||
    root.items.length > MAX_ORDER_LINES
  ) {
    return invalid('Đơn hàng cần từ 1 đến 100 dòng món.');
  }
  return {
    items: root.items.map((raw: unknown) => {
      const line = object(raw, [
        'productId',
        'size',
        'quantity',
        'toppingIds',
        'note',
      ]);
      const ids = line.toppingIds === undefined ? [] : line.toppingIds;
      if (!Array.isArray(ids) || ids.length > MAX_LINE_TOPPINGS) {
        return invalid('Danh sách topping không hợp lệ.');
      }
      const toppingIds = ids.map(parseOrderUuid);
      if (new Set(toppingIds).size !== toppingIds.length) {
        return invalid('Topping không được trùng trong cùng dòng món.');
      }
      return {
        productId: parseOrderUuid(line.productId),
        size: validateSize(line.size),
        quantity: validateQuantity(line.quantity),
        toppingIds,
        note: validateNote(line.note),
      };
    }),
  };
}
