import { OrderStatus, Role } from './constants';
import { assertOrderPayable, assertStatusTransition } from './order-status';

const invalid = expect.objectContaining({ code: 'INVALID_STATUS_TRANSITION' });
const states: OrderStatus[] = [
  'PENDING',
  'PAID',
  'PREPARING',
  'READY',
  'COMPLETED',
  'CANCELLED',
];

describe('API-T22 FR-09-AC4 staff transitions', () => {
  const roles: Role[] = ['STAFF', 'MANAGER', 'CUSTOMER'];
  const allowed: Partial<Record<OrderStatus, OrderStatus>> = {
    PAID: 'PREPARING',
    PREPARING: 'READY',
    READY: 'COMPLETED',
  };

  it('checks all status pairs for every role', () => {
    for (const role of roles) {
      for (const from of states) {
        for (const to of states) {
          const transition = () =>
            assertStatusTransition(from, to, { kind: 'staff', role });
          if (role !== 'CUSTOMER' && allowed[from] === to) {
            expect(transition).not.toThrow();
          } else {
            expect(transition).toThrow(invalid);
          }
        }
      }
    }
  });
});

describe('API-T23 FR-07-AC1/AC2/AC4 payment transitions', () => {
  it('only allows PENDING to PAID after successful payment', () => {
    for (const from of states) {
      for (const to of states) {
        for (const succeeded of [true, false]) {
          const transition = () =>
            assertStatusTransition(from, to, { kind: 'payment', succeeded });
          if (succeeded && from === 'PENDING' && to === 'PAID') {
            expect(transition).not.toThrow();
          } else {
            expect(transition).toThrow(invalid);
          }
        }
      }
    }
  });

  it('only allows a new payment on a pending order', () => {
    expect(() => assertOrderPayable('PENDING')).not.toThrow();
    for (const status of states.filter((state) => state !== 'PENDING')) {
      expect(() => assertOrderPayable(status)).toThrow(
        expect.objectContaining({ code: 'ORDER_NOT_PAYABLE' }),
      );
    }
  });
});

describe('API-T24 FR-10 expiry transitions (Should)', () => {
  it('only cancels expired pending orders when FR-10 is enabled', () => {
    for (const from of states) {
      for (const to of states) {
        for (const enabled of [true, false]) {
          for (const expired of [true, false]) {
            const transition = () =>
              assertStatusTransition(from, to, {
                kind: 'expiry',
                enabled,
                expired,
              });
            if (
              enabled &&
              expired &&
              from === 'PENDING' &&
              to === 'CANCELLED'
            ) {
              expect(transition).not.toThrow();
            } else {
              expect(transition).toThrow(invalid);
            }
          }
        }
      }
    }
  });
});
