import {
  createPaymentRequestHash,
  decideIdempotency,
  StoredPayment,
} from './idempotency';

const body = { orderId: 'order-1', method: 'WALLET' as const };
const request = {
  userId: 'customer-1',
  key: 'key-1',
  requestHash: createPaymentRequestHash(body),
};

describe('API-T25 FR-07-AC3 canonical payment hash', () => {
  it('uses SHA-256 and normalizes key order and absent simulate', () => {
    const hash = createPaymentRequestHash(body);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(
      createPaymentRequestHash({
        simulate: null,
        method: 'WALLET',
        orderId: 'order-1',
      }),
    ).toBe(hash);
    expect(createPaymentRequestHash({ ...body, simulate: undefined })).toBe(
      hash,
    );
  });

  it('changes the hash when order, method or simulation changes', () => {
    const hash = createPaymentRequestHash(body);
    expect(createPaymentRequestHash({ ...body, orderId: 'order-2' })).not.toBe(
      hash,
    );
    expect(createPaymentRequestHash({ ...body, method: 'CARD' })).not.toBe(
      hash,
    );
    expect(createPaymentRequestHash({ ...body, simulate: 'FAILED' })).not.toBe(
      hash,
    );
    expect(createPaymentRequestHash({ ...body, simulate: 'SUCCESS' })).not.toBe(
      createPaymentRequestHash({ ...body, simulate: 'FAILED' }),
    );
  });
});

describe('API-T26 FR-07-AC3 scoped replay and conflict', () => {
  it('returns NEW for no stored record or a different user/key', () => {
    const stored = {
      ...request,
      responseStatus: 200,
      responseBody: { status: 'SUCCESS' },
    };
    expect(decideIdempotency(request)).toEqual({ kind: 'NEW' });
    expect(
      decideIdempotency({ ...request, userId: 'customer-2' }, stored),
    ).toEqual({ kind: 'NEW' });
    expect(decideIdempotency({ ...request, key: 'key-2' }, stored)).toEqual({
      kind: 'NEW',
    });
  });

  it.each([200, 402])('replays the stored HTTP %i response', (status) => {
    const stored: StoredPayment<{ status: string }> = {
      ...request,
      responseStatus: status,
      responseBody: { status: status === 200 ? 'SUCCESS' : 'FAILED' },
    };
    expect(decideIdempotency(request, stored)).toEqual({
      kind: 'REPLAY',
      responseStatus: status,
      responseBody: stored.responseBody,
    });
  });

  it('rejects reuse of the same user/key with a different body', () => {
    const stored = {
      ...request,
      responseStatus: 200,
      responseBody: { status: 'SUCCESS' },
    };
    const changed = createPaymentRequestHash({ ...body, method: 'CARD' });
    expect(() =>
      decideIdempotency({ ...request, requestHash: changed }, stored),
    ).toThrow(expect.objectContaining({ code: 'IDEMPOTENCY_KEY_REUSED' }));
  });
});
