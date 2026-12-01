import { NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderInput } from './dto/create-order.dto';
import { ORDER_DETAIL_SELECT, ORDER_SELECT } from './dto/order-response.dto';
import { OrdersService } from './orders.service';

const productId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const toppingId = '0d680c3d-e957-4c5b-b789-24fb43edbd5e';
const userId = 'customer-1';
const product = {
  id: productId,
  name: 'Coffee',
  basePrice: 29000,
  stock: 5,
  available: true,
  sizes: [
    { size: 'M', extraPrice: 5000 },
    { size: 'S', extraPrice: 0 },
  ],
  productToppings: [
    {
      toppingId,
      topping: { id: toppingId, name: 'Pearl', price: 5000, available: true },
    },
  ],
};
const input: CreateOrderInput = {
  items: [
    { productId, size: 'M', quantity: 2, toppingIds: [toppingId] },
    { productId, size: 'S', quantity: 1, toppingIds: [] },
  ],
};

describe('OrdersService', () => {
  const tx = {
    $queryRaw: jest.fn(),
    product: { findMany: jest.fn(), updateMany: jest.fn() },
    order: { create: jest.fn(), findMany: jest.fn(), findFirst: jest.fn() },
  };
  const prisma = { ...tx, $transaction: jest.fn() };
  const service = new OrdersService(prisma as unknown as PrismaService);
  const result = { id: 'order-1', status: 'PENDING', totalAmount: 107000 };
  beforeEach(() => {
    jest.resetAllMocks();
    prisma.$transaction.mockImplementation(
      async (fn: (client: typeof tx) => unknown) => fn(tx),
    );
    tx.$queryRaw.mockResolvedValue([{ id: productId }]);
    tx.product.findMany.mockResolvedValue([product]);
    tx.product.updateMany.mockResolvedValue({ count: 1 });
    tx.order.create.mockResolvedValue(result);
  });
  it('FR-06-AC1/5 aggregates stock, snapshots server prices and creates PENDING in one transaction', async () => {
    await expect(service.create(userId, input)).resolves.toEqual(result);
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: 'ReadCommitted',
      maxWait: 10000,
      timeout: 15000,
    });
    expect(tx.product.updateMany).toHaveBeenCalledTimes(1);
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: { id: productId, available: true, stock: { gte: 3 } },
      data: { stock: { decrement: 3 } },
    });
    expect(tx.order.create).toHaveBeenCalledWith({
      select: ORDER_SELECT,
      data: expect.objectContaining({
        user: { connect: { id: userId } },
        status: 'PENDING',
        subtotal: 107000,
        discountAmount: 0,
        totalAmount: 107000,
        items: {
          create: [
            expect.objectContaining({
              productName: 'Coffee',
              unitPrice: 39000,
              lineTotal: 78000,
              toppings: {
                create: [
                  {
                    topping: { connect: { id: toppingId } },
                    toppingName: 'Pearl',
                    price: 5000,
                  },
                ],
              },
            }),
            expect.objectContaining({ unitPrice: 29000, lineTotal: 29000 }),
          ],
        },
      }),
    });
    const data = tx.order.create.mock.calls[0][0].data as {
      createdAt: Date;
      expiresAt: Date;
    };
    expect(data.expiresAt.getTime() - data.createdAt.getTime()).toBe(1800000);
  });
  it('locks distinct products in a stable order before reading or decrementing', async () => {
    const secondId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    tx.product.findMany.mockResolvedValue([
      product,
      { ...product, id: secondId },
    ]);
    const lines: CreateOrderInput = {
      items: [
        { productId: secondId, size: 'S', quantity: 1, toppingIds: [] },
        { productId, size: 'S', quantity: 1, toppingIds: [] },
        { productId: secondId, size: 'S', quantity: 1, toppingIds: [] },
      ],
    };
    await expect(service.create(userId, lines)).resolves.toEqual(result);
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    const query = tx.$queryRaw.mock.calls[0][0] as Prisma.Sql;
    expect(query.values).toEqual([productId, secondId]);
    expect(query.sql).toContain('ORDER BY "id" FOR UPDATE');
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.product.findMany.mock.invocationCallOrder[0],
    );
    expect(tx.product.findMany.mock.invocationCallOrder[0]).toBeLessThan(
      tx.product.updateMany.mock.invocationCallOrder[0],
    );
    expect(tx.product.updateMany).toHaveBeenNthCalledWith(1, {
      where: { id: productId, available: true, stock: { gte: 1 } },
      data: { stock: { decrement: 1 } },
    });
    expect(tx.product.updateMany).toHaveBeenNthCalledWith(2, {
      where: { id: secondId, available: true, stock: { gte: 2 } },
      data: { stock: { decrement: 2 } },
    });
  });
  it('rejects empty orders before issuing a row-lock query', async () => {
    await expect(service.create(userId, { items: [] })).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(tx.$queryRaw).not.toHaveBeenCalled();
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
  it('stops retrying after three known rolled-back conflicts', async () => {
    prisma.$transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('conflict', {
        code: 'P2034',
        clientVersion: '5.22.0',
      }),
    );
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'P2034',
    });
    expect(prisma.$transaction).toHaveBeenCalledTimes(3);
  });
  it('FR-06-AC2 rejects combined quantity exceeding stock', async () => {
    tx.product.findMany.mockResolvedValue([{ ...product, stock: 2 }]);
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'OUT_OF_STOCK',
    });
    expect(tx.product.updateMany).not.toHaveBeenCalled();
    expect(tx.order.create).not.toHaveBeenCalled();
  });
  it('rejects unavailable product', async () => {
    tx.product.findMany.mockResolvedValue([{ ...product, available: false }]);
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'OUT_OF_STOCK',
    });
  });
  it('FR-06-AC2 throws if conditional decrement loses race; real rollback requires DB test', async () => {
    tx.product.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'OUT_OF_STOCK',
    });
    expect(tx.order.create).not.toHaveBeenCalled();
  });
  it('FR-06-AC3 missing product', async () => {
    tx.product.findMany.mockResolvedValue([]);
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'PRODUCT_NOT_FOUND',
    });
  });
  it('rejects missing size before updating stock', async () => {
    tx.product.findMany.mockResolvedValue([{ ...product, sizes: [] }]);
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
  it('rejects unavailable topping', async () => {
    tx.product.findMany.mockResolvedValue([
      { ...product, productToppings: [] },
    ]);
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
  it('rejects Int overflow before updating stock', async () => {
    tx.product.findMany.mockResolvedValue([
      { ...product, basePrice: 2147483647 },
    ]);
    await expect(service.create(userId, input)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    expect(tx.product.updateMany).not.toHaveBeenCalled();
  });
  it('retries a rolled-back P2034 transaction', async () => {
    prisma.$transaction.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('conflict', {
        code: 'P2034',
        clientVersion: '5.22.0',
      }),
    );
    await expect(service.create(userId, input)).resolves.toEqual(result);
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
  });
  it('does not retry arbitrary failures', async () => {
    prisma.$transaction.mockRejectedValueOnce(new Error('failure'));
    await expect(service.create(userId, input)).rejects.toThrow('failure');
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });
  it('FR-08-AC2 lists only owner orders newest first', async () => {
    tx.order.findMany.mockResolvedValue([result]);
    await expect(service.findAll(userId)).resolves.toEqual([result]);
    expect(tx.order.findMany).toHaveBeenCalledWith({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: ORDER_SELECT,
    });
  });
  it('FR-08-AC3 loads only order matching id AND owner', async () => {
    tx.order.findFirst.mockResolvedValue(result);
    await expect(service.findOne(userId, 'order-1')).resolves.toEqual(result);
    expect(tx.order.findFirst).toHaveBeenCalledWith({
      where: { id: 'order-1', userId },
      select: ORDER_DETAIL_SELECT,
    });
  });
  it('FR-08-AC3 returns 404 for absent or foreign order', async () => {
    tx.order.findFirst.mockResolvedValue(null);
    await expect(service.findOne(userId, 'order-2')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
