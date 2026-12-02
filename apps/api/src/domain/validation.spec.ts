import {
  normalizeEmail,
  validateEmail,
  validateName,
  validateNote,
  validatePassword,
  validatePaymentMethod,
  validateQuantity,
  validateSize,
} from './validation';

const invalid = expect.objectContaining({ code: 'VALIDATION_ERROR' });

describe('API-T28 FR-05-AC2 registration validation', () => {
  it('validates email syntax', () => {
    expect(validateEmail(' user@example.com ')).toBe('user@example.com');
    for (const value of ['', 'x', 'a@b', 'a@@b.com', 'a b@c.com', null]) {
      expect(() => validateEmail(value)).toThrow(invalid);
    }
  });

  it('requires eight characters, a letter and a digit', () => {
    expect(validatePassword('abcdefg1')).toBe('abcdefg1');
    expect(validatePassword(' abcdef1 ')).toBe(' abcdef1 ');
    for (const value of ['abcdef1', 'abcdefgh', '12345678', null]) {
      expect(() => validatePassword(value)).toThrow(invalid);
    }
  });

  it('checks trimmed name length from one to fifty', () => {
    expect(validateName(' A ')).toBe('A');
    expect(validateName('a'.repeat(50))).toBe('a'.repeat(50));
    for (const value of [' ', 'a'.repeat(51), null]) {
      expect(() => validateName(value)).toThrow(invalid);
    }
  });
});

describe('API-T32 auth input limits', () => {
  it('normalizes email and enforces the 254-character boundary', () => {
    expect(normalizeEmail('  USER@EXAMPLE.COM ')).toBe('user@example.com');
    const suffix = '@example.com';
    const maxEmail = `${'a'.repeat(254 - suffix.length)}${suffix}`;
    expect(validateEmail(maxEmail)).toBe(maxEmail);
    expect(() => validateEmail(`a${maxEmail}`)).toThrow(invalid);
  });

  it('checks bcrypt byte length without trimming or truncating', () => {
    const maxPassword = `${'é'.repeat(35)}a1`;
    expect(Buffer.byteLength(maxPassword, 'utf8')).toBe(72);
    expect(validatePassword(maxPassword)).toBe(maxPassword);
    expect(() => validatePassword(`${maxPassword}a`)).toThrow(invalid);
    expect(validatePassword(' abcdef1 ')).toBe(' abcdef1 ');
  });
});

describe('API-T29 FR-04-AC4/FR-06-AC3 order input validation', () => {
  it('only accepts integer quantities from one to twenty', () => {
    expect(validateQuantity(1)).toBe(1);
    expect(validateQuantity(20)).toBe(20);
    for (const value of [0, 21, -1, 1.5, NaN, Infinity, '2', null]) {
      expect(() => validateQuantity(value)).toThrow(invalid);
    }
  });

  it('accepts optional notes up to two hundred characters', () => {
    expect(validateNote(undefined)).toBeUndefined();
    expect(validateNote('')).toBe('');
    expect(validateNote('a'.repeat(200))).toBe('a'.repeat(200));
    expect(() => validateNote('a'.repeat(201))).toThrow(invalid);
    expect(() => validateNote(null)).toThrow(invalid);
  });

  it('only accepts the defined sizes and payment methods', () => {
    for (const size of ['S', 'M', 'L']) {
      expect(validateSize(size)).toBe(size);
    }
    for (const method of ['WALLET', 'CARD']) {
      expect(validatePaymentMethod(method)).toBe(method);
    }
    expect(() => validateSize('XL')).toThrow(invalid);
    expect(() => validatePaymentMethod('CASH')).toThrow(invalid);
  });
});
