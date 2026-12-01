import { parseCreatePayment, parseIdempotencyKey } from './create-payment.dto';
import { createPaymentRequestHash } from '../../domain/idempotency';
const orderId = '6b3d8d25-b9a4-4c1f-909c-d9c9162ec640';
const valid = { orderId, method: 'WALLET' };
describe('Payments DTO FR-07', () => {
  it('normalizes UUID and accepts WALLET', () => {
    expect(
      parseCreatePayment({ ...valid, orderId: orderId.toUpperCase() }, true),
    ).toEqual(valid);
  });
  it('accepts explicit FAILED when enabled', () => {
    expect(
      parseCreatePayment({ ...valid, simulate: 'FAILED' }, true).simulate,
    ).toBe('FAILED');
  });
  it('ignores simulate when disabled, including invalid values', () => {
    for (const simulate of ['FAILED', 'SUCCESS', 1, null, {}]) {
      expect(
        createPaymentRequestHash(
          parseCreatePayment({ ...valid, simulate }, false),
        ),
      ).toBe(createPaymentRequestHash(parseCreatePayment(valid, false)));
    }
  });
  it.each([
    null,
    [],
    {},
    { ...valid, method: 'CASH' },
    { ...valid, orderId: 'bad' },
    { ...valid, simulate: 'bad' },
    { ...valid, amount: 1 },
    { ...valid, userId: orderId },
  ])('rejects invalid body %j', (body) => {
    expect(() => parseCreatePayment(body, true)).toThrow();
  });
  it.each([undefined, '', 'a b', 'a,b', 'a'.repeat(129), ['a', 'b']])(
    'rejects invalid key %j',
    (key) => {
      expect(() => parseIdempotencyKey(key)).toThrow();
    },
  );
  it('accepts UUID key', () =>
    expect(parseIdempotencyKey(orderId)).toBe(orderId));
});
