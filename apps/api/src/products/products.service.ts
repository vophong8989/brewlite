import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  ProductDetailResponseDto,
  ProductSummaryResponseDto,
} from './dto/product-response.dto';

const SIZE_ORDER: Record<string, number> = {
  S: 1,
  M: 2,
  L: 3,
};

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ProductSummaryResponseDto[]> {
    const products = await this.prisma.product.findMany({
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });

    return products.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      basePrice: product.basePrice,
      imageUrl: product.imageUrl,
      category: product.category,
      available: product.available && product.stock > 0,
    }));
  }

  async findOne(id: string): Promise<ProductDetailResponseDto> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: {
        sizes: true,
        productToppings: {
          where: {
            topping: {
              available: true,
            },
          },
          orderBy: [
            { topping: { price: 'asc' } },
            { topping: { name: 'asc' } },
          ],
          include: {
            topping: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException({
        statusCode: 404,
        error: 'Not Found',
        message: 'Không tìm thấy sản phẩm',
        code: 'PRODUCT_NOT_FOUND',
      });
    }

    const sortedSizes = [...product.sizes]
      .sort((a, b) => (SIZE_ORDER[a.size] ?? 99) - (SIZE_ORDER[b.size] ?? 99))
      .map((item) => ({
        code: item.size,
        extraPrice: item.extraPrice,
      }));

    const toppings = product.productToppings.map((relation) => ({
      id: relation.topping.id,
      name: relation.topping.name,
      price: relation.topping.price,
    }));

    return {
      id: product.id,
      name: product.name,
      description: product.description,
      basePrice: product.basePrice,
      imageUrl: product.imageUrl,
      category: product.category,
      available: product.available && product.stock > 0,
      sizes: sortedSizes,
      toppings,
    };
  }
}
