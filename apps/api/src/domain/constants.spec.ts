import {
  MAX_QUANTITY,
  MAX_VND,
  MIN_QUANTITY,
  ORDER_EXPIRY_MS,
  SIZE_ORDER,
} from './constants';

describe('API-T31 domain limits', () => {
  it('keeps the SRS limits and PostgreSQL Int ceiling', () => {
    expect(SIZE_ORDER).toEqual(['S', 'M', 'L']);
    expect(MIN_QUANTITY).toBe(1);
    expect(MAX_QUANTITY).toBe(20);
    expect(ORDER_EXPIRY_MS).toBe(1_800_000);
    expect(MAX_VND).toBe(2_147_483_647);
  });
});
