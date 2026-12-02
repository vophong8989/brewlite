import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DomainError } from '../domain/errors';
import { calculateExpiresAt } from '../domain/expiry';
import { assertVnd, calculateLinePrice } from '../domain/pricing';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderInput } from './dto/create-order.dto';
import {
  ORDER_DETAIL_SELECT,
  ORDER_SELECT,
  OrderDetailResponse,
  OrderResponse,
} from './dto/order-response.dto';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    input: CreateOrderInput,
  ): Promise<OrderResponse> {
    // Thử lại tối đa 3 lần khi transaction bị rollback do xung đột P2034.
    for (let attempt = 1; ; attempt++) {
      try {
        return await this.prisma.$transaction(
          (tx) => this.createInTransaction(tx, userId, input),
          {
            isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
            maxWait: 10000,
            timeout: 15000,
          },
        );
      } catch (error) {
        if (
          attempt < 3 &&
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2034'
        ) {
          continue;
        }
        throw error;
      }
    }
  }

  private async createInTransaction(
    tx: Prisma.TransactionClient,
    userId: string,
    input: CreateOrderInput,
  ): Promise<OrderResponse> {
    if (input.items.length === 0) {
      throw new DomainError('VALIDATION_ERROR', 'Đơn hàng không được rỗng.');
    }
    // 1. Gộp số lượng của cùng một sản phẩm, kể cả khác size/topping.
    const quantityByProduct = new Map<string, number>();
    for (const line of input.items) {
      quantityByProduct.set(
        line.productId,
        (quantityByProduct.get(line.productId) ?? 0) + line.quantity,
      );
    }
    // 2. Khóa các sản phẩm theo cùng thứ tự ID rồi mới đọc tồn kho.
    // Prisma.join truyền ID dưới dạng tham số SQL.
    const productIds = [...quantityByProduct.keys()].sort();
    await tx.$queryRaw(
      Prisma.sql`
        SELECT "id" FROM "Product"
        WHERE "id" IN (${Prisma.join(productIds)})
        ORDER BY "id" FOR UPDATE
      `,
    );
    const products = await tx.product.findMany({
      where: { id: { in: productIds } },
      include: { sizes: true, productToppings: { include: { topping: true } } },
    });
    const productById = new Map(
      products.map((product) => [product.id, product]),
    );
    for (const id of productIds) {
      const product = productById.get(id);
      if (!product) {
        throw new DomainError('PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm.');
      }
      if (!product.available || product.stock < quantityByProduct.get(id)!) {
        throw new DomainError(
          'OUT_OF_STOCK',
          'Sản phẩm không đủ tồn kho hoặc không còn bán.',
        );
      }
    }
    // 3. Kiểm tra size, topping và tính tiền từ giá trong database.
    let subtotal = 0;
    const items: Prisma.OrderItemCreateWithoutOrderInput[] = [];
    for (const line of input.items) {
      const product = productById.get(line.productId)!;
      const size = product.sizes.find((entry) => entry.size === line.size);
      if (!size) {
        throw new DomainError(
          'VALIDATION_ERROR',
          'Sản phẩm không hỗ trợ kích cỡ đã chọn.',
        );
      }
      const toppings = line.toppingIds.map((id) => {
        const relation = product.productToppings.find(
          (entry) => entry.toppingId === id && entry.topping.available,
        );
        if (!relation) {
          throw new DomainError(
            'VALIDATION_ERROR',
            'Topping không khả dụng cho sản phẩm.',
          );
        }
        return relation.topping;
      });
      const { unitPrice, lineTotal } = calculateLinePrice({
        basePrice: product.basePrice,
        extraPrice: size.extraPrice,
        toppingPrices: toppings.map((topping) => topping.price),
        quantity: line.quantity,
      });
      subtotal = assertVnd(subtotal + lineTotal);
      // Lưu tên và giá tại thời điểm đặt để lịch sử đơn không đổi theo menu.
      items.push({
        product: { connect: { id: product.id } },
        productName: product.name,
        size: line.size,
        quantity: line.quantity,
        note: line.note,
        unitPrice,
        lineTotal,
        toppings: {
          create: toppings.map((topping) => ({
            topping: { connect: { id: topping.id } },
            toppingName: topping.name,
            price: topping.price,
          })),
        },
      });
    }
    // 4. Trừ tồn kho; điều kiện stock >= quantity ngăn tồn kho âm.
    for (const id of productIds) {
      const quantity = quantityByProduct.get(id)!;
      const result = await tx.product.updateMany({
        where: { id, available: true, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (result.count !== 1) {
        throw new DomainError(
          'OUT_OF_STOCK',
          'Sản phẩm không đủ tồn kho hoặc không còn bán.',
        );
      }
    }
    // 5. Tạo đơn PENDING. Nếu có lỗi, transaction hoàn tác cả phần trừ kho.
    const createdAt = new Date();
    return tx.order.create({
      data: {
        user: { connect: { id: userId } },
        status: 'PENDING',
        subtotal,
        discountAmount: 0,
        totalAmount: subtotal,
        createdAt,
        expiresAt: calculateExpiresAt(createdAt),
        items: { create: items },
      },
      select: ORDER_SELECT,
    });
  }

  findAll(userId: string): Promise<OrderResponse[]> {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: ORDER_SELECT,
    });
  }

  async findOne(userId: string, id: string): Promise<OrderDetailResponse> {
    const order = await this.prisma.order.findFirst({
      where: { id, userId },
      select: ORDER_DETAIL_SELECT,
    });
    if (!order) {
      // Trả cùng lỗi 404 cho đơn không tồn tại hoặc không thuộc người dùng.
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }
    return order;
  }
}
