import {
  MAX_NAME_LENGTH,
  MAX_NOTE_LENGTH,
  MAX_QUANTITY,
  MIN_NAME_LENGTH,
  MIN_PASSWORD_LENGTH,
  MIN_QUANTITY,
  PaymentMethod,
  Size,
} from './constants';
import { DomainError } from './errors';

function invalid(message: string): never {
  throw new DomainError('VALIDATION_ERROR', message);
}

export function validateEmail(value: unknown): string {
  // Kiểm tra định dạng phổ biến; không xác minh hộp thư tồn tại.
  if (
    typeof value !== 'string' ||
    Array.from(value.trim()).length > 254 ||
    !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(value.trim())
  ) {
    invalid('Email không đúng định dạng.');
  }
  return value.trim();
}

export function normalizeEmail(value: unknown): string {
  return validateEmail(validateEmail(value).toLowerCase());
}

export function validatePassword(value: unknown): string {
  if (
    typeof value !== 'string' ||
    Array.from(value).length < MIN_PASSWORD_LENGTH ||
    !/\p{L}/u.test(value) ||
    !/[0-9]/u.test(value)
  ) {
    invalid('Mật khẩu cần ít nhất 8 ký tự, có chữ và số.');
  }
  // bcrypt chỉ sử dụng tối đa 72 byte UTF-8 của mật khẩu.
  if (Buffer.byteLength(value, 'utf8') > 72) {
    invalid('Mật khẩu không được vượt quá 72 byte UTF-8.');
  }
  // Không trim hoặc biến đổi mật khẩu.
  return value;
}

export function validateName(value: unknown): string {
  if (typeof value !== 'string') {
    invalid('Tên phải là chuỗi.');
  }
  const name = value.trim();
  const length = Array.from(name).length;
  if (length < MIN_NAME_LENGTH || length > MAX_NAME_LENGTH) {
    invalid('Tên phải có từ 1 đến 50 ký tự.');
  }
  return name;
}

export function validateQuantity(value: unknown): number {
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < MIN_QUANTITY ||
    value > MAX_QUANTITY
  ) {
    invalid('Số lượng phải là số nguyên từ 1 đến 20.');
  }
  return value;
}

export function validateNote(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string' || Array.from(value).length > MAX_NOTE_LENGTH) {
    invalid('Ghi chú phải là chuỗi tối đa 200 ký tự.');
  }
  return value;
}

export function validateSize(value: unknown): Size {
  if (value !== 'S' && value !== 'M' && value !== 'L') {
    invalid('Kích cỡ phải là S, M hoặc L.');
  }
  return value;
}

export function validatePaymentMethod(value: unknown): PaymentMethod {
  if (value !== 'WALLET' && value !== 'CARD') {
    invalid('Phương thức thanh toán phải là WALLET hoặc CARD.');
  }
  return value;
}
