import { AuthUser } from '../auth/auth-user';
import { ORDER_SELECT } from '../orders/dto/order-response.dto';
import { PrismaService } from '../prisma/prisma.service';
import { StaffTargetStatus } from './dto/update-order-status.dto';
import { StaffOrdersService } from './staff-orders.service';

const staff: AuthUser = { id: 'staff-1', role: 'STAFF' };
const manager: AuthUser = { id: 'manager-1', role: 'MANAGER' };
const customer: AuthUser = { id: 'customer-1', role: 'CUSTOMER' };
const id = 'order-1';

describe('StaffOrdersService', () => {
  const tx = {
    order: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
  };
  const prisma = { ...tx, $transaction: jest.fn() };
  const service = new StaffOrdersService(prisma as unknown as PrismaService);
  beforeEach(() => {
    jest.resetAllMocks();
    prisma.$transaction.mockImplementation(
      async (fn: (client: typeof tx) => unknown) => fn(tx),
    );
    tx.order.findMany.mockResolvedValue([]);
    tx.order.findUnique.mockResolvedValue({ status: 'PAID' });
    tx.order.updateMany.mockResolvedValue({ count: 1 });
    tx.order.findUniqueOrThrow.mockResolvedValue({ id, status: 'PREPARING' });
  });
  it.each([staff, manager])('FR-09-AC3 queue for $role', async (user) => {
    await expect(service.findQueue(user)).resolves.toEqual([]);
    expect(tx.order.findMany).toHaveBeenCalledWith({
      where: { status: { in: ['PAID', 'PREPARING', 'READY'] } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: ORDER_SELECT,
    });
  });
  it('denies customer queue and update without database access', async () => {
    expect(() => service.findQueue(customer)).toThrow(
      expect.objectContaining({ code: 'FORBIDDEN' }),
    );
    await expect(
      service.updateStatus(customer, id, 'PREPARING'),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(tx.order.findMany).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
  const allowed: [string, StaffTargetStatus, AuthUser][] = [
    ['PAID', 'PREPARING', staff],
    ['PREPARING', 'READY', manager],
    ['READY', 'COMPLETED', staff],
  ];
  it.each(allowed)(
    'FR-09-AC4 %s -> %s uses conditional update',
    async (from, to, user) => {
      tx.order.findUnique.mockResolvedValue({ status: from });
      tx.order.findUniqueOrThrow.mockResolvedValue({ id, status: to });
      await expect(service.updateStatus(user, id, to)).resolves.toEqual({
        id,
        status: to,
      });
      expect(tx.order.updateMany).toHaveBeenCalledWith({
        where: { id, status: from },
        data: { status: to },
      });
      expect(tx.order.findUniqueOrThrow).toHaveBeenCalledWith({
        where: { id },
        select: ORDER_SELECT,
      });
    },
  );
  const denied: [string, StaffTargetStatus][] = [
    ['PENDING', 'PREPARING'],
    ['PAID', 'READY'],
    ['PAID', 'COMPLETED'],
    ['READY', 'PREPARING'],
    ['COMPLETED', 'COMPLETED'],
    ['CANCELLED', 'PREPARING'],
    ['PREPARING', 'PREPARING'],
  ];
  it.each(denied)('rejects %s -> %s', async (from, to) => {
    tx.order.findUnique.mockResolvedValue({ status: from });
    await expect(service.updateStatus(staff, id, to)).rejects.toMatchObject({
      code: 'INVALID_STATUS_TRANSITION',
    });
    expect(tx.order.updateMany).not.toHaveBeenCalled();
  });
  it('404 when order missing', async () => {
    tx.order.findUnique.mockResolvedValue(null);
    await expect(
      service.updateStatus(staff, id, 'PREPARING'),
    ).rejects.toMatchObject({ status: 404 });
    expect(tx.order.updateMany).not.toHaveBeenCalled();
  });
  it('409 if concurrent request changed status', async () => {
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service.updateStatus(staff, id, 'PREPARING'),
    ).rejects.toMatchObject({ code: 'INVALID_STATUS_TRANSITION' });
    expect(tx.order.findUniqueOrThrow).not.toHaveBeenCalled();
  });
});
