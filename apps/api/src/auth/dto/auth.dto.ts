import { DomainError } from '../../domain/errors';
import {
  normalizeEmail,
  validateName,
  validatePassword,
} from '../../domain/validation';

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

function readBody(body: unknown, fields: readonly string[]) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new DomainError('VALIDATION_ERROR', 'Body phải là object.');
  }
  const input = body as Record<string, unknown>;
  if (
    Object.keys(input).some((key) => !fields.includes(key)) ||
    fields.some(
      (key) =>
        !Object.prototype.hasOwnProperty.call(input, key) ||
        typeof input[key] !== 'string',
    )
  ) {
    throw new DomainError(
      'VALIDATION_ERROR',
      'Body chứa trường lạ hoặc thiếu trường bắt buộc.',
    );
  }
  return input;
}

export function parseRegisterDto(body: unknown): RegisterDto {
  const input = readBody(body, ['email', 'password', 'name']);
  return {
    email: normalizeEmail(input.email),
    password: validatePassword(input.password),
    name: validateName(input.name),
  };
}

export function parseLoginDto(body: unknown): LoginDto {
  const input = readBody(body, ['email', 'password']);
  // Định dạng thông tin đăng nhập không hợp lệ cũng trả lỗi xác thực chung.
  return { email: input.email as string, password: input.password as string };
}
