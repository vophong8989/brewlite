import { ConfigService } from '@nestjs/config';
import {
  JWT_SECRET_PLACEHOLDERS,
  jwtExpirySeconds,
  requireJwtSecret,
} from './jwt-config';

function config(values: Record<string, string | undefined>): ConfigService {
  return { get: (key: string) => values[key] } as unknown as ConfigService;
}

describe('API-T53 JWT configuration', () => {
  it.each<[string | undefined, number]>([
    [undefined, 3600],
    ['1h', 3600],
    ['30m', 1800],
    ['3600', 3600],
    ['7d', 604800],
    ['15s', 15],
  ])('parses duration %s', (value, expected) => {
    expect(jwtExpirySeconds(config({ JWT_EXPIRES_IN: value }))).toBe(expected);
  });

  it.each(['0', '0s', '-1h', '', ' ', 'abc', '1.5h', '1w', '999999999999999d'])(
    'rejects invalid duration %j',
    (value) => {
      expect(() => jwtExpirySeconds(config({ JWT_EXPIRES_IN: value }))).toThrow(
        'JWT_EXPIRES_IN',
      );
    },
  );

  it.each([undefined, '', ' '])('rejects missing secret %j', (value) => {
    expect(() => requireJwtSecret(config({ JWT_SECRET: value }))).toThrow(
      'JWT_SECRET',
    );
  });

  it.each([...JWT_SECRET_PLACEHOLDERS, '  CHANGE-ME  ', 'short-secret'])(
    'rejects unsafe production secret %j',
    (value) => {
      expect(() =>
        requireJwtSecret(config({ NODE_ENV: 'production', JWT_SECRET: value })),
      ).toThrow('JWT_SECRET');
    },
  );

  it('accepts a configured local secret and a long non-placeholder secret', () => {
    expect(
      requireJwtSecret(
        config({ NODE_ENV: 'development', JWT_SECRET: 'local' }),
      ),
    ).toBe('local');
    const secret = 'test-only-0123456789-abcdefghijklmnopqrstuv';
    expect(
      requireJwtSecret(config({ NODE_ENV: 'production', JWT_SECRET: secret })),
    ).toBe(secret);
  });
});
