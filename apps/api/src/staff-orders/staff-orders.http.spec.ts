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
import { StaffOrdersModule } from './staff-orders.module';
import { StaffOrdersService } from './staff-orders.service';

const userId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const orderId = 'c629f191-7aae-45af-b83b-5237f689f14c';
const path = `/staff/orders/${orderId}/status`;
const result = {
  id: orderId,
  status: 'PREPARING',
  items: [{ size: 'M', toppings: [] }],
};

describe('Staff Orders HTTP with actual guards and mocked DB/service', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let token: string;
  const prisma = { user: { findUnique: jest.fn() } };
  const orders = { findQueue: jest.fn(), updateStatus: jest.fn() };
  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        StaffOrdersModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(StaffOrdersService)
      .useValue(orders)
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) =>
          ({
            JWT_SECRET: 'test-only-staff-secret-not-for-production',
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
    prisma.user.findUnique.mockResolvedValue({ id: userId, role: 'STAFF' });
    orders.findQueue.mockResolvedValue([result]);
    orders.updateStatus.mockResolvedValue(result);
    token = jwt.sign({ sub: userId, role: 'CUSTOMER' });
  });
  afterAll(async () => {
    await app?.close();
  });
  it.each(['STAFF', 'MANAGER'])(
    'FR-09-AC3/4 current DB role %s can read and update',
    async (role) => {
      prisma.user.findUnique.mockResolvedValue({ id: userId, role });
      await request(app.getHttpServer())
        .get('/staff/orders')
        .set('Authorization', `Bearer ${token}`)
        .expect(200, [result]);
      await request(app.getHttpServer())
        .patch(path)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'PREPARING' })
        .expect(200, result);
      expect(orders.findQueue).toHaveBeenCalledWith({ id: userId, role });
      expect(orders.updateStatus).toHaveBeenCalledWith(
        { id: userId, role },
        orderId,
        'PREPARING',
      );
    },
  );
  it('customer denied even with stale STAFF token', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: userId, role: 'CUSTOMER' });
    const stale = jwt.sign({ sub: userId, role: 'STAFF' });
    await request(app.getHttpServer())
      .get('/staff/orders')
      .set('Authorization', `Bearer ${stale}`)
      .expect(403);
    await request(app.getHttpServer())
      .patch(path)
      .set('Authorization', `Bearer ${stale}`)
      .send({ status: 'PREPARING' })
      .expect(403);
    expect(orders.findQueue).not.toHaveBeenCalled();
    expect(orders.updateStatus).not.toHaveBeenCalled();
  });
  it('missing JWT denied', async () => {
    await request(app.getHttpServer()).get('/staff/orders').expect(401);
    await request(app.getHttpServer())
      .patch(path)
      .send({ status: 'PREPARING' })
      .expect(401);
  });
  it('invalid JWT denied', async () => {
    await request(app.getHttpServer())
      .get('/staff/orders')
      .set('Authorization', 'Bearer invalid')
      .expect(401);
  });
  it('expired JWT denied', async () => {
    const expired = jwt.sign({ sub: userId, role: 'STAFF' }, { expiresIn: -1 });
    await request(app.getHttpServer())
      .get('/staff/orders')
      .set('Authorization', `Bearer ${expired}`)
      .expect(401);
  });
  it('deleted account denied', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await request(app.getHttpServer())
      .get('/staff/orders')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });
  it.each(['CANCELLED', 'PAID', 'PENDING', 'UNKNOWN'])(
    'FR-09-AC4 invalid target %s returns 409',
    async (status) => {
      const r = await request(app.getHttpServer())
        .patch(path)
        .set('Authorization', `Bearer ${token}`)
        .send({ status })
        .expect(409);
      expect(r.body.code).toBe('INVALID_STATUS_TRANSITION');
      expect(orders.updateStatus).not.toHaveBeenCalled();
    },
  );
  it('rejects extra field', async () => {
    await request(app.getHttpServer())
      .patch(path)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'READY', userId })
      .expect(400);
    expect(orders.updateStatus).not.toHaveBeenCalled();
  });
  it('rejects malformed UUID', async () => {
    await request(app.getHttpServer())
      .patch('/staff/orders/not-uuid/status')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'READY' })
      .expect(400);
    expect(orders.updateStatus).not.toHaveBeenCalled();
  });
  it('missing order returns 404', async () => {
    orders.updateStatus.mockRejectedValue(
      new NotFoundException('Order not found'),
    );
    await request(app.getHttpServer())
      .patch(path)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'READY' })
      .expect(404);
  });
  it('invalid transition or lost race returns 409', async () => {
    orders.updateStatus.mockRejectedValue(
      new DomainError('INVALID_STATUS_TRANSITION', 'Invalid transition'),
    );
    const r = await request(app.getHttpServer())
      .patch(path)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'READY' })
      .expect(409);
    expect(r.body.code).toBe('INVALID_STATUS_TRANSITION');
  });
});
