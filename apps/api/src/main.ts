import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { buildBrewLiteOpenApi } from './openapi/brewlite-openapi';
import { installHttpSecurity } from './common/security/http-security';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';
import {
  parseCorsOrigins,
  validateStartupEnvironment,
} from './config/env.validation';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  // ConfigModule.forRoot đã nạp .env trước khi kiểm tra biến môi trường.
  validateStartupEnvironment();
  app.enableShutdownHooks();
  app.useLogger(app.get(Logger));

  const allowedOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);
  app.enableCors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  });

  installHttpSecurity(app);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());

  if (process.env.NODE_ENV !== 'production') {
    const document = buildBrewLiteOpenApi(app);
    SwaggerModule.setup('api-docs', app, document);
  }

  const port = Number(process.env.PORT) || 3001;
  await app.listen(port);
}

void bootstrap();
