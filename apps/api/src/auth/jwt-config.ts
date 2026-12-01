import { ConfigService } from '@nestjs/config';

// Dùng chung cho JwtModule và JwtStrategy; không lưu secret thật trong mã.
export const JWT_SECRET_PLACEHOLDERS = [
  'change-me',
  'replace-with-a-long-random-local-secret',
  'replace-with-a-long-random-production-secret',
  'change-me-local-only-use-at-least-32-characters',
] as const;

export function requireJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET');
  if (typeof secret !== 'string' || !secret.trim()) {
    throw new Error('JWT_SECRET chưa được cấu hình.');
  }
  if (config.get<string>('NODE_ENV') === 'production') {
    if (
      JWT_SECRET_PLACEHOLDERS.some(
        (placeholder) => placeholder === secret.trim().toLowerCase(),
      )
    ) {
      throw new Error('JWT_SECRET production không được dùng giá trị mẫu.');
    }
    if (Array.from(secret.trim()).length < 32) {
      throw new Error('JWT_SECRET production cần ít nhất 32 ký tự.');
    }
  }
  return secret;
}

export function jwtExpirySeconds(config: ConfigService): number {
  const configured = config.get<string>('JWT_EXPIRES_IN');
  const raw =
    configured === undefined
      ? '1h'
      : typeof configured === 'string'
        ? configured.trim()
        : '';
  const match = /^(\d+)(s|m|h|d)?$/.exec(raw);
  const multiplier: Record<string, number> = {
    s: 1,
    m: 60,
    h: 3600,
    d: 86400,
  };
  const seconds = match ? Number(match[1]) * multiplier[match[2] || 's'] : NaN;
  if (!Number.isSafeInteger(seconds) || seconds <= 0) {
    throw new Error('JWT_EXPIRES_IN phải là thời lượng dương (s/m/h/d).');
  }
  return seconds;
}
