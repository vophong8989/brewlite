import { JWT_SECRET_PLACEHOLDERS } from './jwt-config';
import { validateSeedCredentials } from './seed-credentials';

const staff = 'staff@example.com';
const manager = 'manager@example.com';
const valid = 'Test-only-123';

describe('seed credentials', () => {
  it('normalizes both emails consistently with login', () => {
    expect(
      validateSeedCredentials(
        ' STAFF@EXAMPLE.COM ',
        ' MANAGER@EXAMPLE.COM ',
        valid,
        valid,
        true,
      ),
    ).toEqual({ staffEmail: staff, managerEmail: manager });
  });

  it('rejects invalid and duplicate normalized emails', () => {
    expect(() =>
      validateSeedCredentials('invalid', manager, valid, valid, false),
    ).toThrow();
    expect(() =>
      validateSeedCredentials(
        staff,
        ' STAFF@EXAMPLE.COM ',
        valid,
        valid,
        false,
      ),
    ).toThrow('Email seed STAFF');
  });

  it('enforces the UTF-8 bcrypt boundary on both passwords', () => {
    const boundary = 'é'.repeat(36);
    expect(() =>
      validateSeedCredentials(staff, manager, boundary, boundary, false),
    ).not.toThrow();
    for (const invalid of [' ', `${boundary}a`]) {
      expect(() =>
        validateSeedCredentials(staff, manager, invalid, valid, false),
      ).toThrow('SEED_STAFF_PASSWORD');
      expect(() =>
        validateSeedCredentials(staff, manager, valid, invalid, false),
      ).toThrow('SEED_MANAGER_PASSWORD');
    }
  });

  it.each([...JWT_SECRET_PLACEHOLDERS, ' CHANGE-ME '])(
    'rejects production placeholder %j for either role',
    (placeholder) => {
      expect(() =>
        validateSeedCredentials(staff, manager, placeholder, valid, true),
      ).toThrow('SEED_STAFF_PASSWORD');
      expect(() =>
        validateSeedCredentials(staff, manager, valid, placeholder, true),
      ).toThrow('SEED_MANAGER_PASSWORD');
    },
  );

  it('preserves local demo placeholder compatibility', () => {
    expect(() =>
      validateSeedCredentials(staff, manager, 'change-me', 'change-me', false),
    ).not.toThrow();
  });
});
