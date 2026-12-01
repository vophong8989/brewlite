import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { createPaymentRequestHash } from '../domain/idempotency';
import { PaymentsService } from './payments.service';
import { CreatePaymentInput } from './dto/create-payment.dto';
const userId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const orderId = '449c4a1e-0695-4e3e-9331-420516de51b0';
const input: CreatePaymentInput = { orderId, method: 'WALLET' };
const key = 'key-1';
const pending = { id: orderId, status: 'PENDING', totalAmount: 39000 };
const tx = {
  $queryRaw: jest.fn(),
  payment: { findUnique: jest.fn(), create: jest.fn() },
  order: { updateMany: jest.fn() },
};
const db = { $transaction: jest.fn() };
const service = new PaymentsService(db as unknown as PrismaService);
function saved(data: CreatePaymentInput, status: number, body: object) {
  return {
    userId,
    idempotencyKey: key,
    requestHash: createPaymentRequestHash(data),
    responseStatus: status,
    responseBody: body,
  };
}
describe('Payments service FR-07', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    db.$transaction.mockImplementation((fn: (client: typeof tx) => unknown) =>
      fn(tx),
    );
    tx.$queryRaw.mockResolvedValue([pending]);
    tx.payment.findUnique.mockResolvedValue(null);
    tx.order.updateMany.mockResolvedValue({ count: 1 });
    tx.payment.create.mockResolvedValue({});
  });
  it('AC1 success uses server amount, scoped key and conditional update', async () => {
    const r = await service.pay(userId, key, input);
    expect(r.responseStatus).toBe(200);
    expect(r.responseBody).toMatchObject({
      orderId,
      status: 'SUCCESS',
      orderStatus: 'PAID',
    });
    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: orderId, userId, status: 'PENDING' },
      data: { status: 'PAID' },
    });
    expect(tx.payment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId,
        orderId,
        amount: 39000,
        status: 'SUCCESS',
        responseBody: r.responseBody,
        responseStatus: 200,
      }),
    });
    expect(tx.payment.findUnique).toHaveBeenCalledWith({
      where: { userId_idempotencyKey: { userId, idempotencyKey: key } },
    });
  });
  it('AC2 failure persists 402 without changing order', async () => {
    const r = await service.pay(userId, key, { ...input, simulate: 'FAILED' });
    expect(r.responseStatus).toBe(402);
    expect(r.responseBody).toMatchObject({ code: 'PAYMENT_DECLINED' });
    expect(tx.order.updateMany).not.toHaveBeenCalled();
    expect(tx.payment.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        status: 'FAILED',
        responseStatus: 402,
        responseBody: r.responseBody,
      }),
    });
  });
  it.each([200, 402])('AC3 replay %i even after PAID', async (status) => {
    const body = { stored: true };
    tx.$queryRaw.mockResolvedValue([{ ...pending, status: 'PAID' }]);
    tx.payment.findUnique.mockResolvedValue(saved(input, status, body));
    expect(await service.pay(userId, key, input)).toEqual({
      responseStatus: status,
      responseBody: body,
    });
    expect(tx.payment.create).not.toHaveBeenCalled();
    expect(tx.order.updateMany).not.toHaveBeenCalled();
  });
  it('AC3 same key different body returns conflict before payable check', async () => {
    tx.$queryRaw.mockResolvedValue([{ ...pending, status: 'PAID' }]);
    tx.payment.findUnique.mockResolvedValue(
      saved({ ...input, method: 'CARD' }, 200, {}),
    );
    await expect(service.pay(userId, key, input)).rejects.toMatchObject({
      code: 'IDEMPOTENCY_KEY_REUSED',
    });
  });
  it('AC4 rejects new key on PAID order', async () => {
    tx.$queryRaw.mockResolvedValue([{ ...pending, status: 'PAID' }]);
    await expect(service.pay(userId, key, input)).rejects.toMatchObject({
      code: 'ORDER_NOT_PAYABLE',
    });
  });
  it('AC5 rejects foreign or absent order before replay', async () => {
    tx.$queryRaw.mockResolvedValue([]);
    await expect(service.pay(userId, key, input)).rejects.toMatchObject({
      status: 404,
    });
    expect(tx.payment.findUnique).not.toHaveBeenCalled();
  });
  it('conditional update failure does not create payment', async () => {
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.pay(userId, key, input)).rejects.toMatchObject({
      code: 'ORDER_NOT_PAYABLE',
    });
    expect(tx.payment.create).not.toHaveBeenCalled();
  });
  it('retries unique conflict in a new transaction and replays winner', async () => {
    db.$transaction.mockRejectedValueOnce(
      new Prisma.PrismaClientKnownRequestError('unique', {
        code: 'P2002',
        clientVersion: '5.22.0',
      }),
    );
    tx.payment.findUnique.mockResolvedValue(
      saved(input, 200, { stored: true }),
    );
    expect(await service.pay(userId, key, input)).toEqual({
      responseStatus: 200,
      responseBody: { stored: true },
    });
    expect(db.$transaction).toHaveBeenCalledTimes(2);
    expect(tx.payment.create).not.toHaveBeenCalled();
  });
  it('unexpected DB error propagates without retry', async () => {
    db.$transaction.mockRejectedValueOnce(new Error('DB failure'));
    await expect(service.pay(userId, key, input)).rejects.toThrow('DB failure');
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });
});
