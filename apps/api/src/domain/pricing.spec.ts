import { MAX_VND } from './constants';
import { calculateLinePrice, calculateOrderTotals } from './pricing';

const line = {
  basePrice: 30_000,
  extraPrice: 5_000,
  toppingPrices: [3_000, 5_000],
  quantity: 2,
};

describe('API-T20 FR-06-AC5 pricing', () => {
  it('includes size and toppings before multiplying', () => {
    expect(calculateLinePrice(line)).toEqual({
      unitPrice: 43_000,
      lineTotal: 86_000,
    });
  });

  it.each([1, 20])('accepts boundary quantity %i', (quantity) => {
    expect(calculateLinePrice({ ...line, quantity }).lineTotal).toBe(
      43_000 * quantity,
    );
  });

  it('calculates subtotal and discount', () => {
    expect(calculateOrderTotals([line, line], 12_000)).toEqual({
      subtotal: 172_000,
      discountAmount: 12_000,
      totalAmount: 160_000,
    });
    expect(calculateOrderTotals([line]).totalAmount).toBe(86_000);
    expect(calculateOrderTotals([line], 86_000).totalAmount).toBe(0);
  });
});

describe('API-T21 FR-06-AC3 pricing validation', () => {
  it.each([-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
    'rejects invalid money %s',
    (basePrice) => {
      expect(() => calculateLinePrice({ ...line, basePrice })).toThrow(
        expect.objectContaining({ code: 'VALIDATION_ERROR' }),
      );
    },
  );

  it('rejects invalid extra price and topping even if sum is positive', () => {
    expect(() => calculateLinePrice({ ...line, extraPrice: -1 })).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
    expect(() => calculateLinePrice({ ...line, toppingPrices: [0.1] })).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });

  it('rejects amounts exceeding PostgreSQL Int during aggregation', () => {
    const maxLine = {
      basePrice: MAX_VND,
      extraPrice: 0,
      toppingPrices: [],
      quantity: 1,
    };
    expect(calculateLinePrice(maxLine).lineTotal).toBe(MAX_VND);
    expect(() => calculateLinePrice({ ...maxLine, quantity: 2 })).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
    expect(() => calculateOrderTotals([maxLine, maxLine])).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });

  it('rejects empty orders and invalid discounts', () => {
    for (const discount of [-1, 0.5, 86_001, NaN]) {
      expect(() => calculateOrderTotals([line], discount)).toThrow(
        expect.objectContaining({ code: 'VALIDATION_ERROR' }),
      );
    }
    expect(() => calculateOrderTotals([])).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });
});
