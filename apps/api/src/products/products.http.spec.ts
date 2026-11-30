import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { GlobalExceptionFilter } from '../common/filters/http-exception.filter';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

describe('Products HTTP endpoints (Sprint 1)', () => {
  let app: INestApplication;

  const mockPrismaService = {
    product: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [
        ProductsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('API-T10 GET /products returns no stock', async () => {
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

    const response = await request(app.getHttpServer())
      .get('/products')
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
    for (const item of response.body as Record<string, unknown>[]) {
      expect(item.stock).toBeUndefined();
    }
    expect(response.body[1].available).toBe(false);
  });

  it('API-T11 invalid UUID returns VALIDATION_ERROR', async () => {
    const response = await request(app.getHttpServer())
      .get('/products/not-a-uuid')
      .expect(400);

    expect(response.body).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: 'ID sản phẩm không đúng định dạng UUID',
      code: 'VALIDATION_ERROR',
    });
  });

  it('API-T12 missing product returns PRODUCT_NOT_FOUND', async () => {
    mockPrismaService.product.findUnique.mockResolvedValue(null);

    const response = await request(app.getHttpServer())
      .get('/products/11111111-1111-1111-1111-111111111111')
      .expect(404);

    expect(response.body).toEqual({
      statusCode: 404,
      error: 'Not Found',
      message: 'Không tìm thấy sản phẩm',
      code: 'PRODUCT_NOT_FOUND',
    });
  });
});
