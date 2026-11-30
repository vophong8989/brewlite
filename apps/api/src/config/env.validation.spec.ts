import { parseCorsOrigins, validateStartupEnvironment } from './env.validation';

const valid = {
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://localhost/brewlite',
  JWT_SECRET: 'unit-test-example-long-value-only',
  CORS_ORIGIN: 'https://example.com,http://localhost:3000',
  PORT: '3001',
  PAYMENT_ALLOW_SIMULATE: 'false',
};

describe('SEC env validation', () => {
  it('accepts valid production configuration', () => {
    expect(() => validateStartupEnvironment(valid)).not.toThrow();
  });
  it.each(['', 'mysql://localhost/db', 'postgresql://localhost/', 'not-a-url'])(
    'rejects malformed DB URL %s',
    (DATABASE_URL) => {
      expect(() =>
        validateStartupEnvironment({ ...valid, DATABASE_URL }),
      ).toThrow('DATABASE_URL');
    },
  );
  it.each([
    '',
    '*',
    'https://example.com/path',
    'https://example.com/',
    'https://user@example.com',
    'https://example.com,',
  ])('rejects unsafe or malformed production origin %s', (CORS_ORIGIN) => {
    expect(() => validateStartupEnvironment({ ...valid, CORS_ORIGIN })).toThrow(
      'CORS_ORIGIN',
    );
  });
  it.each(['0', '65536', '1.5', 'abc'])('rejects invalid port %s', (PORT) => {
    expect(() => validateStartupEnvironment({ ...valid, PORT })).toThrow(
      'PORT',
    );
  });
  it('rejects enabled simulation in production', () => {
    expect(() =>
      validateStartupEnvironment({ ...valid, PAYMENT_ALLOW_SIMULATE: 'true' }),
    ).toThrow('PAYMENT_ALLOW_SIMULATE');
  });
  it('rejects invalid simulation flag and NODE_ENV', () => {
    expect(() =>
      validateStartupEnvironment({ ...valid, PAYMENT_ALLOW_SIMULATE: 'yes' }),
    ).toThrow('PAYMENT_ALLOW_SIMULATE');
    expect(() =>
      validateStartupEnvironment({ ...valid, NODE_ENV: 'prod' }),
    ).toThrow('NODE_ENV');
  });
  it('parses exact allowlist, drops wildcards and duplicates', () => {
    expect(
      parseCorsOrigins('https://example.com, *,https://example.com,invalid'),
    ).toEqual(['https://example.com']);
    expect(parseCorsOrigins()).toEqual(['http://localhost:3000']);
  });
});
