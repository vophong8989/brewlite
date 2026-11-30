import { DomainError } from './errors';

describe('API-T30 domain error contract', () => {
  it('preserves the domain code and message without HTTP metadata', () => {
    const error = new DomainError('OUT_OF_STOCK', 'Không đủ tồn kho.');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('DomainError');
    expect(error.code).toBe('OUT_OF_STOCK');
    expect(error.message).toBe('Không đủ tồn kho.');
    expect(error).not.toHaveProperty('statusCode');
  });
});
