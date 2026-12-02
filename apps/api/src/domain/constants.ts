export const MIN_PASSWORD_LENGTH = 8;
export const MIN_NAME_LENGTH = 1;
export const MAX_NAME_LENGTH = 50;
export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 20;
export const MAX_NOTE_LENGTH = 200;
export const ORDER_EXPIRY_MS = 30 * 60 * 1000;
// Giới hạn cột Int của PostgreSQL/Prisma.
export const MAX_VND = 2_147_483_647;

export const SIZE_ORDER = ['S', 'M', 'L'] as const;
export type Size = (typeof SIZE_ORDER)[number];
export type Role = 'CUSTOMER' | 'STAFF' | 'MANAGER';
export type PaymentMethod = 'WALLET' | 'CARD';
export type PaymentSimulation = 'SUCCESS' | 'FAILED';
export type OrderStatus =
  'PENDING' | 'PAID' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED';
