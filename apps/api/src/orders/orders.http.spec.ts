import {
  INestApplication,
  NotFoundException,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { GlobalExceptionFilter } from '../common/filters/http-exception.filter';
import { DomainError } from '../domain/errors';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersModule } from './orders.module';
import { OrdersService } from './orders.service';

const userId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const productId = '449c4a1e-0695-4e3e-9331-420516de51b0';
const orderId = 'c629f191-7aae-45af-b83b-5237f689f14c';
const body = { items: [{ productId, size: 'M', quantity: 1 }] };
const result = { id: orderId, status: 'PENDING', totalAmount: 30000 };

describe('Orders HTTP with real JWT guards and mocked service/Prisma', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let token: string;
  const prisma = { user: { findUnique: jest.fn() } };
  const orders = { create: jest.fn(), findAll: jest.fn(), findOne: jest.fn() };
  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        OrdersModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(OrdersService)
      .useValue(orders)
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) =>
          ({
            JWT_SECRET: 'test-only-orders-secret-not-for-production',
            JWT_EXPIRES_IN: '1h',
            NODE_ENV: 'test',
          })[key as 'JWT_SECRET' | 'JWT_EXPIRES_IN' | 'NODE_ENV'],
      })
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
    jwt = moduleRef.get(JwtService);
  });
  beforeEach(() => {
    jest.resetAllMocks();
    prisma.user.findUnique.mockResolvedValue({ id: userId, role: 'CUSTOMER' });
    orders.create.mockResolvedValue(result);
    orders.findAll.mockResolvedValue([result]);
    orders.findOne.mockResolvedValue(result);
    token = jwt.sign({ sub: userId, role: 'CUSTOMER' });
  });
  afterAll(async () => {
    await app?.close();
  });
  it('FR-06-AC1 POST 201 uses authenticated user and parsed body', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${token}`)
      .send(body)
      .expect(201, result);
    expect(orders.create).toHaveBeenCalledWith(userId, {
      items: [{ ...body.items[0], toppingIds: [], note: undefined }],
    });
  });
  it('FR-06-AC4 missing token returns 401', async () => {
    await request(app.getHttpServer()).post('/orders').send(body).expect(401);
    expect(orders.create).not.toHaveBeenCalled();
  });
  it('FR-06-AC4 invalid token returns 401', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', 'Bearer invalid')
      .send(body)
      .expect(401);
  });
  it('FR-06-AC4 expired token returns 401', async () => {
    const expired = jwt.sign(
      { sub: userId, role: 'CUSTOMER' },
      { expiresIn: -1 },
    );
    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${expired}`)
      .send(body)
      .expect(401);
  });
  it.each(['STAFF', 'MANAGER'])(
    'FR-06-AC4 uses current DB role %s, not token claim',
    async (role) => {
      prisma.user.findUnique.mockResolvedValue({ id: userId, role });
      await request(app.getHttpServer())
        .post('/orders')
        .set('Authorization', `Bearer ${token}`)
        .send(body)
        .expect(403);
      expect(orders.create).not.toHaveBeenCalled();
    },
  );
  it('deleted user returns 401', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });
  it('rejects injected price field before calling service', async () => {
    await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...body, totalAmount: 1 })
      .expect(400);
    expect(orders.create).not.toHaveBeenCalled();
  });
  it('FR-06-AC2 maps domain OUT_OF_STOCK to 409', async () => {
    orders.create.mockRejectedValue(
      new DomainError('OUT_OF_STOCK', 'Out of stock'),
    );
    const response = await request(app.getHttpServer())
      .post('/orders')
      .set('Authorization', `Bearer ${token}`)
      .send(body)
      .expect(409);
    expect(response.body.code).toBe('OUT_OF_STOCK');
  });
  it('FR-08-AC2 GET list passes current user', async () => {
    await request(app.getHttpServer())
      .get('/orders')
      .set('Authorization', `Bearer ${token}`)
      .expect(200, [result]);
    expect(orders.findAll).toHaveBeenCalledWith(userId);
  });
  it('FR-08-AC3 GET detail passes owner and UUID', async () => {
    await request(app.getHttpServer())
      .get(`/orders/${orderId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200, result);
    expect(orders.findOne).toHaveBeenCalledWith(userId, orderId);
  });
  it('FR-08-AC3 maps absent/foreign order to 404', async () => {
    orders.findOne.mockRejectedValue(
      new NotFoundException('Không tìm thấy đơn hàng.'),
    );
    await request(app.getHttpServer())
      .get(`/orders/${orderId}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(404);
  });
  it('malformed UUID returns 400', async () => {
    await request(app.getHttpServer())
      .get('/orders/not-uuid')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
    expect(orders.findOne).not.toHaveBeenCalled();
  });
  it('FR-08-AC4 list without token returns 401', async () => {
    await request(app.getHttpServer()).get('/orders').expect(401);
  });
});
