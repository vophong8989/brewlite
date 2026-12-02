import { Injectable, NotFoundException } from '@nestjs/common';
import { AuthUser } from '../auth/auth-user';
import { DomainError } from '../domain/errors';
import { assertStatusTransition } from '../domain/order-status';
import { ORDER_SELECT, OrderResponse } from '../orders/dto/order-response.dto';
import { PrismaService } from '../prisma/prisma.service';
import { StaffTargetStatus } from './dto/update-order-status.dto';

@Injectable()
export class StaffOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private assertStaff(user: AuthUser): void {
    if (user.role !== 'STAFF' && user.role !== 'MANAGER') {
      throw new DomainError('FORBIDDEN', 'Không có quyền thực hiện thao tác.');
    }
  }

  findQueue(user: AuthUser): Promise<OrderResponse[]> {
    this.assertStaff(user);
    // Đề xuất queue MVP: đơn đã thanh toán chưa hoàn thành, cũ nhất trước.
    return this.prisma.order.findMany({
      where: { status: { in: ['PAID', 'PREPARING', 'READY'] } },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      select: ORDER_SELECT,
    });
  }

  async updateStatus(
    user: AuthUser,
    id: string,
    status: StaffTargetStatus,
  ): Promise<OrderResponse> {
    this.assertStaff(user);
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        select: { status: true },
      });
      if (!order) {
        throw new NotFoundException('Không tìm thấy đơn hàng.');
      }
      assertStatusTransition(order.status, status, {
        kind: 'staff',
        role: user.role,
      });
      // Compare-and-set: request khác thắng trước thì trả 409, không ghi đè.
      const updated = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status },
      });
      if (updated.count !== 1) {
        throw new DomainError(
          'INVALID_STATUS_TRANSITION',
          'Trạng thái đơn đã thay đổi.',
        );
      }
      return tx.order.findUniqueOrThrow({
        where: { id },
        select: ORDER_SELECT,
      });
    });
  }
}
