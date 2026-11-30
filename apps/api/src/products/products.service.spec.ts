import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Size } from '@prisma/client';
import { ParseUuidValidationPipe } from '../common/pipes/parse-uuid-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('ProductsService & ProductsController (Sprint 1)', () => {
  let service: ProductsService;
  let controller: ProductsController;

  const mockPrismaService = {
    product: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        ProductsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<ProductsService>(ProductsService);
    controller = module.get<ProductsController>(ProductsController);
    jest.clearAllMocks();
  });

  describe('GET /products (ISS-13)', () => {
    it('API-T01 FR-01-AC1 lists products without stock', async () => {
      mockPrismaService.product.findMany.mockResolvedValue([
        {
          id: '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640',
          name: 'Cà phê sữa đá',
          description: 'Cà phê pha phin cùng sữa đặc',
          basePrice: 29000,
          imageUrl: '/images/menu/ca-phe-sua-da.svg',
          category: 'coffee',
          stock: 30,
          available: true,
        },
        {
          id: '59b06b02-57ea-4744-90ef-488114e99fca',
          name: 'Trà đào',
          description: 'Trà đào thanh mát',
          basePrice: 35000,
          imageUrl: '/images/menu/tra-dao.svg',
          category: 'tea',
          stock: 12,
          available: false,
        },
        {
          id: 'e4605e47-62a6-48ea-899b-50e7badc041a',
          name: 'Trà chanh',
          description: 'Trà xanh chanh tươi giải nhiệt',
          basePrice: 25000,
          imageUrl: '/images/menu/tra-chanh.svg',
          category: 'tea',
          stock: 0,
          available: true,
        },
      ]);

      const result = await controller.findAll();

      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith({
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      expect(result).toEqual([
        {
          id: '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640',
          name: 'Cà phê sữa đá',
          description: 'Cà phê pha phin cùng sữa đặc',
          basePrice: 29000,
          imageUrl: '/images/menu/ca-phe-sua-da.svg',
          category: 'coffee',
          available: true,
        },
        {
          id: '59b06b02-57ea-4744-90ef-488114e99fca',
          name: 'Trà đào',
          description: 'Trà đào thanh mát',
          basePrice: 35000,
          imageUrl: '/images/menu/tra-dao.svg',
          category: 'tea',
          available: false,
        },
        {
          id: 'e4605e47-62a6-48ea-899b-50e7badc041a',
          name: 'Trà chanh',
          description: 'Trà xanh chanh tươi giải nhiệt',
          basePrice: 25000,
          imageUrl: '/images/menu/tra-chanh.svg',
          category: 'tea',
          available: false,
        },
      ]);
      expect(result[0]).not.toHaveProperty('stock');
    });

    it('Orders products consistently by createdAt and id', async () => {
      mockPrismaService.product.findMany.mockResolvedValue([]);

      await service.findAll();

      expect(mockPrismaService.product.findMany).toHaveBeenCalledWith({
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
    });

    it('API-T07 FR-01-AC2 returns empty products array', async () => {
      mockPrismaService.product.findMany.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('GET /products/:id (ISS-14)', () => {
    it('API-T02 FR-03-AC1 sorts size and toppings', async () => {
      const productId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
      mockPrismaService.product.findUnique.mockResolvedValue({
        id: productId,
        name: 'Cà phê sữa đá',
        description: 'Cà phê pha phin cùng sữa đặc',
        basePrice: 29000,
        imageUrl: '/images/menu/ca-phe-sua-da.svg',
        category: 'coffee',
        stock: 30,
        available: true,
        sizes: [
          { size: Size.L, extraPrice: 10000 },
          { size: Size.S, extraPrice: 0 },
          { size: Size.M, extraPrice: 5000 },
        ],
        productToppings: [
          {
            topping: {
              id: '0d680c3d-e957-4c5b-b789-24fb43edbd5e',
              name: 'Trân châu đen',
              price: 5000,
            },
          },
          {
            topping: {
              id: 'c131ee9e-bead-436d-9637-62fb7c5c2d67',
              name: 'Thạch cà phê',
              price: 6000,
            },
          },
        ],
      });

      const result = await controller.findOne(productId);

      expect(mockPrismaService.product.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: productId },
          include: expect.objectContaining({
            sizes: true,
            productToppings: expect.objectContaining({
              orderBy: [
                { topping: { price: 'asc' } },
                { topping: { name: 'asc' } },
              ],
            }),
          }),
        }),
      );

      expect(result).toEqual({
        id: productId,
        name: 'Cà phê sữa đá',
        description: 'Cà phê pha phin cùng sữa đặc',
        basePrice: 29000,
        imageUrl: '/images/menu/ca-phe-sua-da.svg',
        category: 'coffee',
        available: true,
        sizes: [
          { code: 'S', extraPrice: 0 },
          { code: 'M', extraPrice: 5000 },
          { code: 'L', extraPrice: 10000 },
        ],
        toppings: [
          {
            id: '0d680c3d-e957-4c5b-b789-24fb43edbd5e',
            name: 'Trân châu đen',
            price: 5000,
          },
          {
            id: 'c131ee9e-bead-436d-9637-62fb7c5c2d67',
            name: 'Thạch cà phê',
            price: 6000,
          },
        ],
      });
      expect(result).not.toHaveProperty('stock');
    });

    it('API-T03 FR-03-AC2 returns 404 for missing product', async () => {
      const missingId = '11111111-1111-1111-1111-111111111111';
      mockPrismaService.product.findUnique.mockResolvedValue(null);

      await expect(service.findOne(missingId)).rejects.toThrow(
        NotFoundException,
      );

      try {
        await service.findOne(missingId);
      } catch (error) {
        expect(error).toBeInstanceOf(NotFoundException);
        expect((error as NotFoundException).getResponse()).toEqual({
          statusCode: 404,
          error: 'Not Found',
          message: 'Không tìm thấy sản phẩm',
          code: 'PRODUCT_NOT_FOUND',
        });
      }
    });

    it('API-T04 throws 400 VALIDATION_ERROR for invalid UUID', () => {
      const pipe = new ParseUuidValidationPipe();

      expect(() => pipe.transform('not-a-uuid')).toThrow(BadRequestException);

      try {
        pipe.transform('not-a-uuid');
      } catch (error) {
        expect(error).toBeInstanceOf(BadRequestException);
        expect((error as BadRequestException).getResponse()).toEqual({
          statusCode: 400,
          error: 'Bad Request',
          message: 'ID sản phẩm không đúng định dạng UUID',
          code: 'VALIDATION_ERROR',
        });
      }
    });
  });
});
