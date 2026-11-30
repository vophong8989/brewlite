function validOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      ['http:', 'https:'].includes(url.protocol) &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.origin === value
    );
  } catch {
    return false;
  }
}

export function validateStartupEnvironment(env = process.env): void {
  const nodeEnv = env.NODE_ENV || 'development';
  if (!['development', 'test', 'production'].includes(nodeEnv)) {
    throw new Error('NODE_ENV không hợp lệ.');
  }
  const databaseUrl = env.DATABASE_URL?.trim();
  let validDatabase = false;
  try {
    const url = new URL(databaseUrl || '');
    validDatabase =
      ['postgres:', 'postgresql:'].includes(url.protocol) &&
      !!url.hostname &&
      url.pathname.length > 1 &&
      !url.hash;
  } catch {
    // Do not log connection strings or parser errors containing credentials.
  }
  if (!validDatabase) {
    throw new Error('DATABASE_URL phải là URL PostgreSQL hợp lệ.');
  }
  if (
    env.PORT !== undefined &&
    (!/^\d+$/.test(env.PORT) ||
      Number(env.PORT) < 1 ||
      Number(env.PORT) > 65535)
  ) {
    throw new Error('PORT phải là số nguyên từ 1 đến 65535.');
  }
  if (
    env.PAYMENT_ALLOW_SIMULATE !== undefined &&
    !['true', 'false'].includes(env.PAYMENT_ALLOW_SIMULATE)
  ) {
    throw new Error('PAYMENT_ALLOW_SIMULATE phải là true hoặc false.');
  }
  if (nodeEnv === 'production') {
    // JwtModule/JwtStrategy additionally enforce length and placeholder checks.
    const jwtSecret = env.JWT_SECRET?.trim();
    if (!jwtSecret || jwtSecret === 'change-me') {
      throw new Error('JWT_SECRET production chưa được cấu hình an toàn.');
    }
    const origins = (env.CORS_ORIGIN || '').split(',').map((v) => v.trim());
    if (!origins.every(validOrigin)) {
      throw new Error(
        'CORS_ORIGIN production phải là allowlist origin cụ thể.',
      );
    }
    if (env.PAYMENT_ALLOW_SIMULATE === 'true') {
      throw new Error('PAYMENT_ALLOW_SIMULATE không được bật ở production.');
    }
  }
}

export function parseCorsOrigins(rawOrigins?: string): string[] {
  const source = rawOrigins?.trim() || 'http://localhost:3000';
  return [
    ...new Set(
      source
        .split(',')
        .map((origin) => origin.trim())
        .filter(validOrigin),
    ),
  ];
}
