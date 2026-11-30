import {
  ArgumentsHost,
  BadRequestException,
  HttpException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DomainError, DomainErrorCode } from '../../domain/errors';
import { DOMAIN_HTTP_STATUS } from '../../domain/http-status';
import { GlobalExceptionFilter } from './http-exception.filter';

const cases: [DomainErrorCode, number, string][] = [
  ['VALIDATION_ERROR', 400, 'Bad Request'],
  ['OUT_OF_STOCK', 409, 'Conflict'],
  ['INVALID_STATUS_TRANSITION', 409, 'Conflict'],
  ['ORDER_NOT_PAYABLE', 409, 'Conflict'],
  ['IDEMPOTENCY_KEY_REUSED', 422, 'Unprocessable Entity'],
  ['PAYMENT_DECLINED', 402, 'Payment Required'],
  ['PRODUCT_NOT_FOUND', 404, 'Not Found'],
  ['EMAIL_TAKEN', 409, 'Conflict'],
  ['INVALID_CREDENTIALS', 401, 'Unauthorized'],
  ['PROMOTION_INVALID', 422, 'Unprocessable Entity'],
  ['UNAUTHORIZED', 401, 'Unauthorized'],
  ['FORBIDDEN', 403, 'Forbidden'],
];

function render(exception: unknown, requestId: unknown = 'req-123') {
  const response = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ id: requestId }),
    }),
  } as unknown as ArgumentsHost;
  new GlobalExceptionFilter().catch(exception, host);
  return response;
}

describe('API-T50 domain HTTP mapping', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('covers all declared domain codes without extra entries', () => {
    expect(Object.keys(DOMAIN_HTTP_STATUS).sort()).toEqual(
      cases.map(([code]) => code).sort(),
    );
  });

  it.each(cases)('maps %s to %i', (code, statusCode, error) => {
    const response = render(new DomainError(code, 'Thông báo an toàn.'));
    expect(response.status).toHaveBeenCalledWith(statusCode);
    expect(response.json).toHaveBeenCalledWith({
      statusCode,
      error,
      message: 'Thông báo an toàn.',
      code,
    });
    expect(Logger.prototype.warn).not.toHaveBeenCalledWith(
      expect.stringContaining('Thông báo an toàn.'),
    );
  });

  it('API-T51 preserves existing validation and product errors', () => {
    const validation = render(new BadRequestException(['Invalid input']));
    expect(validation.json).toHaveBeenCalledWith({
      statusCode: 400,
      error: 'Bad Request',
      message: 'Invalid input',
      code: 'VALIDATION_ERROR',
    });
    const missing = render(
      new NotFoundException({
        message: 'Không tìm thấy sản phẩm',
        code: 'PRODUCT_NOT_FOUND',
      }),
    );
    expect(missing.json).toHaveBeenCalledWith({
      statusCode: 404,
      error: 'Not Found',
      message: 'Không tìm thấy sản phẩm',
      code: 'PRODUCT_NOT_FOUND',
    });
  });

  it.each([
    new Error('private database detail'),
    new HttpException('private database detail', 500),
    'private database detail',
  ])('API-T52 hides unexpected 500 details', (exception) => {
    const response = render(exception);
    expect(response.status).toHaveBeenCalledWith(500);
    expect(response.json).toHaveBeenCalledWith({
      statusCode: 500,
      error: 'Internal Server Error',
      message: 'Lỗi hệ thống nội bộ',
    });
    expect(Logger.prototype.error).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'Unexpected internal error',
        errorType:
          exception instanceof Error
            ? exception.constructor.name
            : 'UnknownError',
        requestId: 'req-123',
      }),
    );
    expect(
      JSON.stringify(jest.mocked(Logger.prototype.error).mock.calls),
    ).not.toContain('private database detail');
  });

  it.each(['development', 'production'])(
    'API-T52 logs safe diagnostic context in %s',
    (environment) => {
      const previous = process.env.NODE_ENV;
      try {
        process.env.NODE_ENV = environment;
        const error = new Error('secret://private-dsn');
        error.stack =
          'Error: secret://private-dsn\n    at run (/private/path/service.ts:12:3)';
        render(error, 'request-7');
        const log = jest.mocked(Logger.prototype.error).mock.calls[0][0];
        expect(log).toMatchObject({
          errorType: 'Error',
          requestId: 'request-7',
        });
        if (environment === 'production') {
          expect(log).not.toHaveProperty('stackFrames');
        } else {
          expect(log).toHaveProperty('stackFrames', ['service.ts:12:3']);
        }
        expect(JSON.stringify(log)).not.toContain('private-dsn');
        expect(JSON.stringify(log)).not.toContain('/private/path');
      } finally {
        if (previous === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = previous;
      }
    },
  );

  it('API-T52 omits unsafe request identifiers from logs', () => {
    render(new Error('private database detail'), 'bad\nrequest');
    const log = jest.mocked(Logger.prototype.error).mock.calls[0][0];
    expect(log).not.toHaveProperty('requestId');
  });
});
