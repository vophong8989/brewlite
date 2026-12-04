import { normalizeEmail } from '../domain/validation';
import { JWT_SECRET_PLACEHOLDERS } from './jwt-config';

// Validate before writing either user; passwords are never normalized or logged.
export function validateSeedCredentials(
  rawStaffEmail: string,
  rawManagerEmail: string,
  staffPassword: string,
  managerPassword: string,
  isProd: boolean,
): { staffEmail: string; managerEmail: string } {
  const staffEmail = normalizeEmail(rawStaffEmail);
  const managerEmail = normalizeEmail(rawManagerEmail);
  if (staffEmail === managerEmail) {
    throw new Error('Email seed STAFF và MANAGER phải khác nhau.');
  }
  for (const [key, password] of [
    ['SEED_STAFF_PASSWORD', staffPassword],
    ['SEED_MANAGER_PASSWORD', managerPassword],
  ]) {
    if (!password.trim() || Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error(`${key} không hợp lệ (rỗng hoặc vượt 72 byte UTF-8).`);
    }
    if (
      isProd &&
      JWT_SECRET_PLACEHOLDERS.some(
        (placeholder) => placeholder === password.trim().toLowerCase(),
      )
    ) {
      throw new Error(`${key} production không được dùng giá trị mẫu.`);
    }
  }
  return { staffEmail, managerEmail };
}
