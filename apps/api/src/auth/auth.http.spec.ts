import {
  Controller,
  Get,
  INestApplication,
  UseGuards,
  ValidationPipe,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import { GlobalExceptionFilter } from '../common/filters/http-exception.filter';
import { PrismaService } from '../prisma/prisma.service';
import { AuthModule } from './auth.module';
import { AuthUser } from './auth-user';
import { CurrentUser } from './decorators/current-user.decorator';
import { Roles } from './decorators/roles.decorator';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

@Controller('test-auth')
@UseGuards(JwtAuthGuard, RolesGuard)
class TestAuthController {
  @Get('staff')
  @Roles('STAFF', 'MANAGER')
  staff(@CurrentUser() user: AuthUser) {
    return user;
  }
}

const testSecret = 'test-only-brewlite-jwt-secret-not-for-deployment';
const input = {
  email: ' USER@EXAMPLE.COM ',
  password: 'LocalPassword1',
  name: ' User ',
};
const publicUser = {
  id: 'user-1',
  email: 'user@example.com',
  name: 'User',
  role: 'CUSTOMER',
};
const staff = { id: 'user-1', role: 'STAFF' };

describe('Auth HTTP and guards', () => {
  let app: INestApplication;
  let jwt: JwtService;
  let passwordHash: string;
  const prisma = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        AuthModule,
      ],
      controllers: [TestAuthController],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(ConfigService)
      .useValue({
        get: (key: string) =>
          ({
            JWT_SECRET: testSecret,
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
    passwordHash = await bcrypt.hash(input.password, 10);
  });

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.user.findUnique.mockImplementation(
      async ({ where }: { where: { id?: string; email?: string } }) =>
        where.id === staff.id ? staff : null,
    );
    prisma.user.create.mockResolvedValue(publicUser);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('API-T44 register 201 returns only public CUSTOMER fields', async () => {
    const result = await request(app.getHttpServer())
      .post('/auth/register')
      .send(input)
      .expect(201);
    expect(result.body).toEqual(publicUser);
  });

  it.each([
    { email: input.email, password: input.password },
    { ...input, role: 'MANAGER' },
    { ...input, extra: true },
    { ...input, password: 'weak' },
    { ...input, email: 'bad-email' },
    { ...input, password: 'a1'.repeat(37) },
    { ...input, name: 12 },
  ])('API-T45 register rejects invalid body %#', async (body) => {
    const result = await request(app.getHttpServer())
      .post('/auth/register')
      .send(body)
      .expect(400);
    expect(result.body).toMatchObject({
      statusCode: 400,
      error: 'Bad Request',
      code: 'VALIDATION_ERROR',
    });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('API-T45 duplicate email returns 409', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
    const result = await request(app.getHttpServer())
      .post('/auth/register')
      .send(input)
      .expect(409);
    expect(result.body).toMatchObject({ statusCode: 409, code: 'EMAIL_TAKEN' });
  });

  it('API-T46 login returns 200 and JWT contains only intended claims', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...publicUser, passwordHash });
    const result = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: input.email, password: input.password })
      .expect(200);
    expect(result.body).toEqual({
      accessToken: expect.any(String),
      user: publicUser,
    });
    const payload = jwt.verify<{
      sub: string;
      role: string;
      iat: number;
      exp: number;
    }>(result.body.accessToken);
    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'role', 'sub']);
    expect(payload.sub).toBe(publicUser.id);
    expect(payload.role).toBe('CUSTOMER');
    expect(payload.exp - payload.iat).toBe(3600);
  });

  it('API-T47 wrong email and wrong password produce identical 401 bodies', async () => {
    const missing = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: input.email, password: input.password })
      .expect(401);
    prisma.user.findUnique.mockResolvedValue({ ...publicUser, passwordHash });
    const wrong = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: input.email, password: 'WrongPassword1' })
      .expect(401);
    expect(missing.body).toEqual({
      statusCode: 401,
      error: 'Unauthorized',
      message: 'Email hoặc mật khẩu không đúng.',
      code: 'INVALID_CREDENTIALS',
    });
    expect(wrong.body).toEqual(missing.body);
  });

  it('API-T48 rejects missing token', async () => {
    const result = await request(app.getHttpServer())
      .get('/test-auth/staff')
      .expect(401);
    expect(result.body.code).toBe('UNAUTHORIZED');
  });

  it.each(['invalid-signature', 'expired', 'malformed'])(
    'API-T48 rejects %s JWT',
    async (kind) => {
      const payload = { sub: staff.id, role: 'STAFF' };
      const token =
        kind === 'malformed'
          ? 'not-a-jwt'
          : jwt.sign(
              payload,
              kind === 'expired'
                ? { expiresIn: -1 }
                : { secret: 'another-test-secret' },
            );
      const result = await request(app.getHttpServer())
        .get('/test-auth/staff')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);
      expect(result.body.code).toBe('UNAUTHORIZED');
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    },
  );

  it('API-T48 rejects token for a deleted user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    const token = jwt.sign({ sub: staff.id, role: 'STAFF' });
    const result = await request(app.getHttpServer())
      .get('/test-auth/staff')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
    expect(result.body.code).toBe('UNAUTHORIZED');
  });

  it('API-T49 allows STAFF and returns CurrentUser without extra fields', async () => {
    const token = jwt.sign({ sub: staff.id, role: 'STAFF' });
    const result = await request(app.getHttpServer())
      .get('/test-auth/staff')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(result.body).toEqual(staff);
  });

  it('API-T49 uses database role, rejecting stale STAFF token', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: staff.id,
      role: 'CUSTOMER',
    });
    const token = jwt.sign({ sub: staff.id, role: 'STAFF' });
    const result = await request(app.getHttpServer())
      .get('/test-auth/staff')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
    expect(result.body.code).toBe('FORBIDDEN');
  });

  it('API-T49 permits a user promoted to MANAGER in the database', async () => {
    const manager = { id: staff.id, role: 'MANAGER' };
    prisma.user.findUnique.mockResolvedValue(manager);
    const token = jwt.sign({ sub: staff.id, role: 'CUSTOMER' });
    const result = await request(app.getHttpServer())
      .get('/test-auth/staff')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(result.body).toEqual(manager);
  });

  it('API-T49 hides database failure rather than treating it as bad credentials', async () => {
    prisma.user.findUnique.mockRejectedValue(
      new Error('private database detail'),
    );
    const token = jwt.sign({ sub: staff.id, role: 'STAFF' });
    const result = await request(app.getHttpServer())
      .get('/test-auth/staff')
      .set('Authorization', `Bearer ${token}`)
      .expect(500);
    expect(result.body).toEqual({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Lỗi hệ thống nội bộ',
    });
  });
});
