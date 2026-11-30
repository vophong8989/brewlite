import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Response } from 'express';

// Chỉ áp dụng ở health endpoint để giữ JSON riêng, không lộ lỗi DB.
@Catch(ServiceUnavailableException)
export class HealthUnavailableFilter implements ExceptionFilter {
  catch(_exception: ServiceUnavailableException, host: ArgumentsHost): void {
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(HttpStatus.SERVICE_UNAVAILABLE)
      .json({ status: 'error', db: 'down' });
  }
}
