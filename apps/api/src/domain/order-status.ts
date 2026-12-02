import { OrderStatus, Role } from './constants';
import { DomainError } from './errors';

export type TransitionContext =
  | { kind: 'staff'; role: Role }
  | { kind: 'payment'; succeeded: boolean }
  | { kind: 'expiry'; enabled: boolean; expired: boolean };

const STAFF_NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  PAID: 'PREPARING',
  PREPARING: 'READY',
  READY: 'COMPLETED',
};

// Ngữ cảnh thanh toán/hết hạn chỉ do service nội bộ tạo.
export function assertStatusTransition(
  from: OrderStatus,
  to: OrderStatus,
  context: TransitionContext,
): void {
  let allowed = false;
  switch (context.kind) {
    case 'staff':
      allowed =
        (context.role === 'STAFF' || context.role === 'MANAGER') &&
        STAFF_NEXT[from] !== undefined &&
        STAFF_NEXT[from] === to;
      break;
    case 'payment':
      allowed = context.succeeded && from === 'PENDING' && to === 'PAID';
      break;
    case 'expiry':
      allowed =
        context.enabled &&
        context.expired &&
        from === 'PENDING' &&
        to === 'CANCELLED';
      break;
  }
  if (!allowed) {
    throw new DomainError(
      'INVALID_STATUS_TRANSITION',
      'Chuyển trạng thái đơn hàng không hợp lệ.',
    );
  }
}

// Chỉ kiểm tra yêu cầu thanh toán mới, sau bước tìm replay.
export function assertOrderPayable(status: OrderStatus): void {
  if (status !== 'PENDING') {
    throw new DomainError(
      'ORDER_NOT_PAYABLE',
      'Đơn hàng không thể thanh toán.',
    );
  }
}
