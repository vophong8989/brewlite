import { parseStaffStatus } from './update-order-status.dto';

describe('Staff status DTO', () => {
  it.each(['PREPARING', 'READY', 'COMPLETED'])('accepts %s', (status) => {
    expect(parseStaffStatus({ status })).toBe(status);
  });
  it.each(['PENDING', 'PAID', 'CANCELLED', 'UNKNOWN', 'ready', ''])(
    'FR-09-AC4 rejects target %s with 409 code',
    (status) => {
      expect(() => parseStaffStatus({ status })).toThrow(
        expect.objectContaining({ code: 'INVALID_STATUS_TRANSITION' }),
      );
    },
  );
  it.each(
    [
      null,
      [],
      {},
      { status: 1 },
      { status: null },
      { status: 'READY', role: 'MANAGER' },
    ].map((body) => [body]),
  )('rejects malformed body %j', (body) => {
    expect(() => parseStaffStatus(body)).toThrow(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
  });
});
