import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { DomainError } from '../../domain/errors';
import { DOMAIN_HTTP_STATUS } from '../../domain/http-status';

interface ErrorBody {
  statusCode: number;
  error: string;
  message: string;
  code?: string;
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    if (exception instanceof DomainError) {
      const statusCode = DOMAIN_HTTP_STATUS[exception.code];
      if (statusCode !== undefined) {
        // Chỉ ghi mã lỗi, không ghi dữ liệu đầu vào hoặc thông tin xác thực.
        this.logger.warn(`Domain error: ${exception.code} (${statusCode})`);
        response.status(statusCode).json({
          statusCode,
          error: this.formatHttpStatusText(statusCode),
          message: exception.message,
          code: exception.code,
        });
        return;
      }
    }

    // /health có thể cần body 503 riêng: dùng filter cục bộ nếu contract chốt.
    if (exception instanceof HttpException && exception.getStatus() !== 500) {
      const statusCode = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      let message = exception.message;
      let error = HttpStatus[statusCode] || 'Error';
      let code: string | undefined;

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resObj = exceptionResponse as Record<string, unknown>;
        if (typeof resObj.error === 'string') {
          error = resObj.error;
        } else {
          error = this.formatHttpStatusText(statusCode);
        }

        if (Array.isArray(resObj.message)) {
          message = resObj.message.join('; ');
          if (!resObj.code && statusCode === HttpStatus.BAD_REQUEST) {
            code = 'VALIDATION_ERROR';
          }
        } else if (typeof resObj.message === 'string') {
          message = resObj.message;
        }

        if (typeof resObj.code === 'string') {
          code = resObj.code;
        }
      } else {
        error = this.formatHttpStatusText(statusCode);
      }

      const body: ErrorBody = {
        statusCode,
        error,
        message,
        ...(code ? { code } : {}),
      };

      response.status(statusCode).json(body);
      return;
    }

    const request = ctx.getRequest<Request & { id?: string | number }>();
    this.logInternalError(exception, request?.id);

    const fallbackBody: ErrorBody = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'Internal Server Error',
      message: 'Lỗi hệ thống nội bộ',
    };

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(fallbackBody);
  }

  private logInternalError(exception: unknown, requestId: unknown): void {
    const candidate =
      exception instanceof Error ? exception.constructor?.name : 'UnknownError';
    const errorType =
      typeof candidate === 'string' &&
      /^[a-zA-Z_$][a-zA-Z0-9_$]{0,79}$/.test(candidate)
        ? candidate
        : 'UnknownError';
    const safeRequestId =
      typeof requestId === 'string' || typeof requestId === 'number'
        ? String(requestId)
        : '';
    const log: {
      event: string;
      errorType: string;
      requestId?: string;
      stackFrames?: string[];
    } = { event: 'Unexpected internal error', errorType };
    if (/^[a-zA-Z0-9_.-]{1,80}$/.test(safeRequestId)) {
      log.requestId = safeRequestId;
    }
    // Chỉ lấy tên tệp và vị trí stack ở ngoài production, không log message/DSN.
    if (process.env.NODE_ENV !== 'production' && exception instanceof Error) {
      const frames = (
        typeof exception.stack === 'string' ? exception.stack : ''
      )
        .split('\n')
        .slice(1)
        .filter((line) => /^\s+at\s/.test(line))
        .map((line) =>
          /(?:^|[(/\\])([a-zA-Z0-9_.-]+\.(?:[cm]?js|tsx?)):(\d+):(\d+)\)?$/.exec(
            line,
          ),
        )
        .filter((match): match is RegExpExecArray => match !== null)
        .slice(0, 10)
        .map((match) => `${match[1]}:${match[2]}:${match[3]}`);
      if (frames.length > 0) {
        log.stackFrames = frames;
      }
    }
    this.logger.error(log);
  }

  private formatHttpStatusText(statusCode: number): string {
    const raw = HttpStatus[statusCode];
    if (!raw) {
      return 'Error';
    }
    return raw
      .split('_')
      .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
      .join(' ');
  }
}
