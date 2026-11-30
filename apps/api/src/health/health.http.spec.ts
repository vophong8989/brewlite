import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { GlobalExceptionFilter } from '../common/filters/http-exception.filter';
import { PrismaService } from '../prisma/prisma.service';
import { HealthModule } from './health.module';

// Mock kiểm chứng HTTP/format, không thay test PostgreSQL thật.
describe('GET /health', () => {
  let app: INestApplication;
  const prisma = { $queryRaw: jest.fn() };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [HealthModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  });

  beforeEach(() => jest.resetAllMocks());
  afterAll(async () => {
    await app.close();
  });

  it('API-T05 NFR-03-AC1 returns 200 when DB is up', async () => {
    prisma.$queryRaw.mockResolvedValue([{ result: 1 }]);
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(200);
    expect(response.body).toEqual({ status: 'ok', db: 'up' });
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(1);
  });

  it('API-T06 NFR-03-AC1 returns sanitized 503 when DB fails', async () => {
    prisma.$queryRaw.mockRejectedValue(new Error('private DB details'));
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(503);
    expect(response.body).toEqual({ status: 'error', db: 'down' });
    expect(response.text).not.toContain('private DB details');
  });

  it('API-T06 returns 503 if database probe times out', async () => {
    prisma.$queryRaw.mockImplementation(() => new Promise(() => undefined));
    const response = await request(app.getHttpServer())
      .get('/health')
      .expect(503);
    expect(response.body).toEqual({ status: 'error', db: 'down' });
  });
});
