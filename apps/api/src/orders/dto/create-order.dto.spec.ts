import { parseCreateOrder, parseOrderUuid } from './create-order.dto';

const productId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const toppingId = '0d680c3d-e957-4c5b-b789-24fb43edbd5e';
const line = { productId, size: 'M', quantity: 2 };

describe('Orders input (FR-06-AC3)', () => {
  it('accepts valid input and defaults toppingIds', () => {
    expect(parseCreateOrder({ items: [line] })).toEqual({
      items: [{ ...line, toppingIds: [], note: undefined }],
    });
  });
  it('normalizes UUIDs and accepts note', () => {
    expect(
      parseCreateOrder({
        items: [
          {
            ...line,
            productId: productId.toUpperCase(),
            toppingIds: [toppingId],
            note: 'Less ice',
          },
        ],
      }).items[0],
    ).toMatchObject({ productId, toppingIds: [toppingId], note: 'Less ice' });
  });
  it.each([
    null,
    [],
    {},
    { items: [] },
    { items: 'bad' },
    { items: [null] },
    { items: [line], userId: productId },
    { items: [line], totalAmount: 1 },
    { items: [line], promotionCode: 'SALE' },
    { items: [{ ...line, unitPrice: 1 }] },
    { items: [{ ...line, productId: 'bad' }] },
    { items: [{ ...line, size: 'XL' }] },
    { items: [{ ...line, quantity: 0 }] },
    { items: [{ ...line, quantity: 21 }] },
    { items: [{ ...line, quantity: 1.5 }] },
    { items: [{ ...line, quantity: '2' }] },
    { items: [{ ...line, note: 'x'.repeat(201) }] },
    { items: [{ ...line, toppingIds: null }] },
    { items: [{ ...line, toppingIds: ['bad'] }] },
    { items: [{ ...line, toppingIds: [toppingId, toppingId.toUpperCase()] }] },
    { items: Array.from({ length: 101 }, () => line) },
  ])('rejects invalid input %#', (input) => {
    expect(() => parseCreateOrder(input)).toThrow();
  });
  it('rejects malformed path UUID', () => {
    expect(() => parseOrderUuid('bad')).toThrow();
  });
});
