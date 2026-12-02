import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenAPIObject } from '@nestjs/swagger';
import { HealthCheckService } from '@nestjs/terminus';
import { Test } from '@nestjs/testing';
import { AuthController } from '../auth/auth.controller';
import { AuthService } from '../auth/auth.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { HealthController } from '../health/health.controller';
import { PrismaHealthIndicator } from '../health/prisma-health.indicator';
import { OrdersController } from '../orders/orders.controller';
import { OrdersService } from '../orders/orders.service';
import { PaymentsController } from '../payments/payments.controller';
import { PaymentsService } from '../payments/payments.service';
import { ProductsController } from '../products/products.controller';
import { ProductsService } from '../products/products.service';
import { StaffOrdersController } from '../staff-orders/staff-orders.controller';
import { StaffOrdersService } from '../staff-orders/staff-orders.service';
import { buildBrewLiteOpenApi } from './brewlite-openapi';

// Real Nest route discovery and Swagger generation; no real DB or credentials.
describe('BrewLite OpenAPI contract', () => {
  let app: INestApplication;
  let doc: OpenAPIObject;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [
        HealthController,
        ProductsController,
        AuthController,
        OrdersController,
        PaymentsController,
        StaffOrdersController,
      ],
      providers: [
        HealthCheckService,
        PrismaHealthIndicator,
        ConfigService,
        ProductsService,
        AuthService,
        OrdersService,
        PaymentsService,
        StaffOrdersService,
      ].map((provide) => ({ provide, useValue: {} })),
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    doc = buildBrewLiteOpenApi(app);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('discovers all 11 endpoints and six tags', () => {
    expect(Object.keys(doc.paths)).toHaveLength(10);
    expect(doc.tags).toHaveLength(6);
    expect(
      Object.values(doc.paths).reduce(
        (count, path) =>
          count +
          Number(!!path.get) +
          Number(!!path.post) +
          Number(!!path.patch),
        0,
      ),
    ).toBe(11);
  });

  it('documents public and protected endpoints separately', () => {
    expect(doc.components?.securitySchemes?.bearer).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    });
    expect(doc.paths['/auth/login'].post?.security).toEqual([]);
    expect(doc.paths['/health'].get?.security).toEqual([]);
    expect(doc.paths['/orders'].post?.security).toEqual([{ bearer: [] }]);
    expect(doc.paths['/staff/orders'].get?.security).toEqual([{ bearer: [] }]);
  });

  it('documents strict order input and actual health/error shapes', () => {
    expect(doc.paths['/orders'].post?.requestBody).toMatchObject({
      required: true,
      content: {
        'application/json': {
          schema: {
            additionalProperties: false,
            required: ['items'],
            properties: {
              items: {
                minItems: 1,
                maxItems: 100,
                items: { additionalProperties: false },
              },
            },
          },
        },
      },
    });
    expect(doc.paths['/health'].get?.responses['503']).toMatchObject({
      content: {
        'application/json': {
          schema: {
            required: ['status', 'db'],
            properties: { db: { enum: ['down'] } },
          },
        },
      },
    });
    expect(doc.paths['/orders/{id}'].get?.responses['404']).toMatchObject({
      content: {
        'application/json': {
          schema: { required: ['statusCode', 'error', 'message'] },
        },
      },
    });
  });

  it('documents idempotency header and all payment outcomes', () => {
    const pay = doc.paths['/payments'].post;
    expect(pay?.parameters).toEqual([
      expect.objectContaining({
        name: 'Idempotency-Key',
        in: 'header',
        required: true,
        schema: expect.objectContaining({
          minLength: 1,
          maxLength: 128,
          pattern: '^[A-Za-z0-9._:-]{1,128}$',
        }),
      }),
    ]);
    expect(Object.keys(pay?.responses ?? {}).sort()).toEqual([
      '200',
      '400',
      '401',
      '402',
      '403',
      '404',
      '409',
      '422',
      '500',
    ]);
  });

  it('documents auth rate limiting and Retry-After', () => {
    for (const route of ['/auth/login', '/auth/register']) {
      expect(doc.paths[route].post?.responses['429']).toMatchObject({
        headers: { 'Retry-After': { schema: { type: 'integer' } } },
        content: {
          'application/json': {
            schema: { required: ['statusCode', 'error', 'message', 'code'] },
          },
        },
      });
    }
  });

  it('documents staff targets and conflict response', () => {
    const patch = doc.paths['/staff/orders/{id}/status'].patch;
    expect(patch?.requestBody).toMatchObject({
      content: {
        'application/json': {
          schema: {
            properties: {
              status: { enum: ['PREPARING', 'READY', 'COMPLETED'] },
            },
          },
        },
      },
    });
    expect(patch?.responses['409']).toBeDefined();
  });
});
