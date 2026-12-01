import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, OrderStatus } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { DomainError } from '../domain/errors';
import {
  createPaymentRequestHash,
  decideIdempotency,
} from '../domain/idempotency';
import { assertOrderPayable } from '../domain/order-status';
import { assertVnd } from '../domain/pricing';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentInput } from './dto/create-payment.dto';

export interface PaymentResult {
  responseStatus: number;
  responseBody: Prisma.JsonValue;
}

type LockedOrder = { id: string; status: OrderStatus; totalAmount: number };

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async pay(
    userId: string,
    key: string,
    input: CreatePaymentInput,
  ): Promise<PaymentResult> {
    const requestHash = createPaymentRequestHash(input);
    // Hai đơn có thể tranh cùng key. Nếu P2002, thử lại sau rollback.
    try {
      return await this.payWithTransaction(userId, key, input, requestHash);
    } catch (error) {
      if (
        !(error instanceof Prisma.PrismaClientKnownRequestError) ||
        error.code !== 'P2002'
      ) {
        throw error;
      }
      return this.payWithTransaction(userId, key, input, requestHash);
    }
  }

  private payWithTransaction(
    userId: string,
    key: string,
    input: CreatePaymentInput,
    requestHash: string,
  ): Promise<PaymentResult> {
    return this.prisma.$transaction(
      async (tx) => {
        // 1. Khóa đơn của chính khách hàng trước khi xử lý thanh toán.
        const [order] = await tx.$queryRaw<LockedOrder[]>`
        SELECT id, status, "totalAmount" FROM "Order"
        WHERE id = ${input.orderId} AND "userId" = ${userId}
        FOR UPDATE
      `;
        if (!order) {
          throw new NotFoundException('Không tìm thấy đơn hàng.');
        }

        // 2. Kiểm tra key cũ trước khi kiểm tra trạng thái đơn.
        const saved = await tx.payment.findUnique({
          where: { userId_idempotencyKey: { userId, idempotencyKey: key } },
        });
        const decision = decideIdempotency(
          { userId, key, requestHash },
          saved
            ? {
                userId: saved.userId,
                key: saved.idempotencyKey,
                requestHash: saved.requestHash,
                responseStatus: saved.responseStatus,
                responseBody: saved.responseBody,
              }
            : null,
        );
        if (decision.kind === 'REPLAY') {
          return {
            responseStatus: decision.responseStatus,
            responseBody: decision.responseBody,
          };
        }
        // 3. Key mới chỉ được thanh toán khi đơn còn PENDING.
        assertOrderPayable(order.status);
        const amount = assertVnd(order.totalAmount);
        const success = input.simulate !== 'FAILED';
        const paymentId = randomUUID();
        const responseStatus = success ? 200 : 402;
        let responseBody: Record<string, string | number>;
        if (success) {
          responseBody = {
            paymentId,
            orderId: order.id,
            status: 'SUCCESS',
            orderStatus: 'PAID',
          };
          const updated = await tx.order.updateMany({
            where: { id: order.id, userId, status: 'PENDING' },
            data: { status: 'PAID' },
          });
          if (updated.count !== 1) {
            throw new DomainError(
              'ORDER_NOT_PAYABLE',
              'Đơn hàng không thể thanh toán.',
            );
          }
        } else {
          // Thanh toán thất bại: đơn vẫn PENDING để khách thử lại.
          responseBody = {
            statusCode: 402,
            error: 'Payment Required',
            code: 'PAYMENT_DECLINED',
            message: 'Thanh toán mô phỏng thất bại.',
          };
        }
        // 4. Lưu giao dịch và kết quả để trả lại khi khách gửi cùng key.
        await tx.payment.create({
          data: {
            id: paymentId,
            userId,
            orderId: order.id,
            method: input.method,
            status: success ? 'SUCCESS' : 'FAILED',
            amount,
            idempotencyKey: key,
            requestHash,
            responseStatus,
            responseBody,
            failureReason: success ? null : 'PAYMENT_DECLINED',
          },
        });
        // Trả 402 bình thường để transaction lưu lại giao dịch thất bại.
        return { responseStatus, responseBody };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
    );
  }
}
