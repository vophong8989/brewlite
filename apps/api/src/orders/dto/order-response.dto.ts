import { Prisma } from '@prisma/client';

// Allowlist: không đưa requestHash, idempotencyKey, responseBody hoặc user ra API.
export const ORDER_SELECT = {
  id: true,
  status: true,
  subtotal: true,
  discountAmount: true,
  totalAmount: true,
  createdAt: true,
  expiresAt: true,
  items: {
    orderBy: { id: 'asc' },
    select: {
      id: true,
      productId: true,
      productName: true,
      size: true,
      quantity: true,
      note: true,
      unitPrice: true,
      lineTotal: true,
      toppings: {
        orderBy: { id: 'asc' },
        select: { toppingId: true, toppingName: true, price: true },
      },
    },
  },
} satisfies Prisma.OrderSelect;

export const ORDER_DETAIL_SELECT = {
  ...ORDER_SELECT,
  payments: {
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      method: true,
      status: true,
      amount: true,
      failureReason: true,
      createdAt: true,
    },
  },
} satisfies Prisma.OrderSelect;

export type OrderResponse = Prisma.OrderGetPayload<{
  select: typeof ORDER_SELECT;
}>;
export type OrderDetailResponse = Prisma.OrderGetPayload<{
  select: typeof ORDER_DETAIL_SELECT;
}>;
