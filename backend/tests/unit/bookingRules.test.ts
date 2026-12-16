import { describe, expect, it } from 'vitest';
import {
  assertCanBook,
  assertCanCancel,
  calculateTotalPrice,
  hasStarted,
} from '../../src/domain/bookingRules.js';
import { AppError } from '../../src/domain/errors.js';

const now = new Date('2027-01-10T12:00:00Z');
const future = new Date('2027-02-01T18:00:00Z');
const past = new Date('2027-01-01T18:00:00Z');

function expectAppError(fn: () => void, code: string, status: number) {
  try {
    fn();
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
    expect((error as AppError).status).toBe(status);
    return;
  }
  throw new Error(`Expected ${code} to be thrown`);
}

describe('calculateTotalPrice', () => {
  it('multiplies the ticket price by the number of tickets', () => {
    expect(calculateTotalPrice(120000, 3)).toBe(360000);
  });

  it('is zero for free events', () => {
    expect(calculateTotalPrice(0, 5)).toBe(0);
  });

  it.each([0, -1, 2.5, Number.NaN, '2' as unknown as number])('rejects %s tickets as invalid', (tickets) => {
    expectAppError(() => calculateTotalPrice(120000, tickets), 'INVALID_TICKET_COUNT', 400);
  });
});

describe('hasStarted', () => {
  it('is false for an event in the future', () => {
    expect(hasStarted(future, now)).toBe(false);
  });

  it('is true for an event in the past', () => {
    expect(hasStarted(past, now)).toBe(true);
  });

  it('is true at the exact start time', () => {
    expect(hasStarted(now, now)).toBe(true);
  });
});

describe('assertCanBook', () => {
  const event = { startsAt: future, seatsAvailable: 5 };

  it('allows a whole number of tickets up to the seats available', () => {
    expect(() => assertCanBook(event, 1, now)).not.toThrow();
    expect(() => assertCanBook(event, 5, now)).not.toThrow();
  });

  it.each([0, -1, 2.5, Number.NaN, '2' as unknown as number])('rejects %s tickets as invalid', (tickets) => {
    expectAppError(() => assertCanBook(event, tickets, now), 'INVALID_TICKET_COUNT', 400);
  });

  it('rejects more tickets than seats available', () => {
    expectAppError(() => assertCanBook(event, 6, now), 'INSUFFICIENT_SEATS', 409);
  });

  it('rejects booking an event that has already started', () => {
    expectAppError(() => assertCanBook({ ...event, startsAt: past }, 1, now), 'EVENT_ALREADY_STARTED', 409);
  });
});

describe('assertCanCancel', () => {
  const booking = { userId: 'user-1', status: 'CONFIRMED' as const };

  it('allows the owner to cancel a confirmed booking before the event starts', () => {
    expect(() => assertCanCancel(booking, 'user-1', future, now)).not.toThrow();
  });

  it('rejects another user', () => {
    expectAppError(() => assertCanCancel(booking, 'user-2', future, now), 'FORBIDDEN', 403);
  });

  it('rejects a booking that is already cancelled', () => {
    expectAppError(
      () => assertCanCancel({ ...booking, status: 'CANCELLED' }, 'user-1', future, now),
      'ALREADY_CANCELLED',
      409,
    );
  });

  it('rejects cancelling once the event has started', () => {
    expectAppError(() => assertCanCancel(booking, 'user-1', past, now), 'EVENT_ALREADY_STARTED', 409);
  });
});
