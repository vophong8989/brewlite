import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { GlobalExceptionFilter } from '../common/filters/http-exception.filter';
import { PrismaService } from '../prisma/prisma.service';
import { DomainError } from '../domain/errors';
import { PaymentsModule } from './payments.module';
import { PaymentsService } from './payments.service';
const userId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const orderId = '449c4a1e-0695-4e3e-9331-420516de51b0';
const body = { orderId, method: 'WALLET' };
describe('Payments HTTP with JWT guards, mock service and Prisma', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let token: string;
  let simulate = 'true';
  const prisma = { user: { findUnique: jest.fn() } };
  const payments = { pay: jest.fn() };
  beforeAll(async () => {
    const mod = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        PaymentsModule,
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(PaymentsService)
      .useValue(payments)
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) =>
          ({
            JWT_SECRET: 'test-only-payments-secret-not-production',
            JWT_EXPIRES_IN: '1h',
            NODE_ENV: 'test',
            PAYMENT_ALLOW_SIMULATE: simulate,
          })[
            key as
              | 'JWT_SECRET'
              | 'JWT_EXPIRES_IN'
              | 'NODE_ENV'
              | 'PAYMENT_ALLOW_SIMULATE'
          ],
      })
      .compile();
    app = mod.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true }),
    );
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
    jwt = mod.get(JwtService);
  });
  beforeEach(() => {
    jest.resetAllMocks();
    simulate = 'true';
    prisma.user.findUnique.mockResolvedValue({ id: userId, role: 'CUSTOMER' });
    payments.pay.mockResolvedValue({
      responseStatus: 200,
      responseBody: { orderId, status: 'SUCCESS' },
    });
    token = jwt.sign({ sub: userId, role: 'CUSTOMER' });
  });
  afterAll(async () => {
    await app?.close();
  });
  function post() {
    return request(app.getHttpServer())
      .post('/payments')
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', 'test-key');
  }
  it('AC1 returns 200 and passes caller ID and key', async () => {
    await post().send(body).expect(200, { orderId, status: 'SUCCESS' });
    expect(payments.pay).toHaveBeenCalledWith(userId, 'test-key', body);
  });
  it('AC2 returns exactly stored 402 body', async () => {
    const failure = {
      statusCode: 402,
      error: 'Payment Required',
      message: 'declined',
      code: 'PAYMENT_DECLINED',
    };
    payments.pay.mockResolvedValue({
      responseStatus: 402,
      responseBody: failure,
    });
    await post()
      .send({ ...body, simulate: 'FAILED' })
      .expect(402, failure);
  });
  it('AC3 maps 422 conflict', async () => {
    payments.pay.mockRejectedValue(
      new DomainError('IDEMPOTENCY_KEY_REUSED', 'Conflict'),
    );
    const r = await post().send(body).expect(422);
    expect(r.body.code).toBe('IDEMPOTENCY_KEY_REUSED');
  });
  it('AC4 missing key is 400', async () => {
    await request(app.getHttpServer())
      .post('/payments')
      .set('Authorization', `Bearer ${token}`)
      .send(body)
      .expect(400);
    expect(payments.pay).not.toHaveBeenCalled();
  });
  it('AC5 missing JWT is 401', async () => {
    await request(app.getHttpServer())
      .post('/payments')
      .set('Idempotency-Key', 'test-key')
      .send(body)
      .expect(401);
  });
  it.each(['STAFF', 'MANAGER'])(
    'AC5 current DB role %s returns 403',
    async (role) => {
      prisma.user.findUnique.mockResolvedValue({ id: userId, role });
      await post().send(body).expect(403);
      expect(payments.pay).not.toHaveBeenCalled();
    },
  );
  it('AC6 disabled simulation stripped', async () => {
    simulate = 'false';
    await post()
      .send({ ...body, simulate: 'FAILED' })
      .expect(200);
    expect(payments.pay).toHaveBeenCalledWith(userId, 'test-key', body);
  });
  it('rejects client amount', async () => {
    await post()
      .send({ ...body, amount: 1 })
      .expect(400);
    expect(payments.pay).not.toHaveBeenCalled();
  });
});
