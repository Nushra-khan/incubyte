import { describe, expect, it } from 'vitest';
import { bookability, canCancel, isNewEvent, LOW_SEATS_THRESHOLD, NEW_EVENT_DAYS, seatsLabel } from './eventStatus';

const now = new Date('2027-01-10T12:00:00Z');
const event = { startsAt: '2027-02-14T14:00:00Z', seatsAvailable: 20 };

describe('bookability', () => {
  it('can be booked when there are seats and it has not started', () => {
    expect(bookability(event, now)).toEqual({ canBook: true });
  });

  it('cannot be booked when sold out', () => {
    expect(bookability({ ...event, seatsAvailable: 0 }, now)).toEqual({ canBook: false, reason: 'Sold out' });
  });

  it('cannot be booked once it has started, even with seats left', () => {
    expect(bookability({ ...event, startsAt: '2027-01-10T12:00:00Z' }, now)).toEqual({
      canBook: false,
      reason: 'Started',
    });
  });

  it('reports "Started" before "Sold out" when both apply', () => {
    expect(bookability({ startsAt: '2027-01-01T00:00:00Z', seatsAvailable: 0 }, now)).toEqual({ canBook: false, reason: 'Started' });
  });
});

describe('seatsLabel', () => {
  it('shows the plain count when plenty are left', () => {
    expect(seatsLabel(120)).toEqual({ text: '120', tone: 'normal' });
  });

  it('flags low availability', () => {
    expect(seatsLabel(LOW_SEATS_THRESHOLD)).toEqual({ text: `${LOW_SEATS_THRESHOLD} left`, tone: 'low' });
  });

  it('shows sold out', () => {
    expect(seatsLabel(0)).toEqual({ text: 'Sold out', tone: 'none' });
  });
});

describe('canCancel', () => {
  const booking = { status: 'CONFIRMED' as const, event: { startsAt: '2027-02-14T14:00:00Z' } };

  it('allows cancelling a confirmed booking for an event that has not started', () => {
    expect(canCancel(booking, now)).toBe(true);
  });

  it('does not allow cancelling a cancelled booking', () => {
    expect(canCancel({ ...booking, status: 'CANCELLED' }, now)).toBe(false);
  });

  it('does not allow cancelling once the event has started', () => {
    expect(canCancel({ ...booking, event: { startsAt: '2027-01-09T00:00:00Z' } }, now)).toBe(false);
  });
});

describe('bookability of a cancelled event', () => {
  it('cannot be booked once cancelled', () => {
    expect(bookability({ ...event, cancelledAt: '2027-01-09T12:00:00Z' }, now)).toEqual({ canBook: false, reason: 'Cancelled' });
  });
});

describe('isNewEvent', () => {
  it(`is new for ${NEW_EVENT_DAYS} days after it was added`, () => {
    expect(isNewEvent({ createdAt: '2027-01-08T12:00:01Z' }, now)).toBe(true);
    expect(isNewEvent({ createdAt: '2027-01-07T12:00:00Z' }, now)).toBe(false);
  });

  it('is not new when the date is unknown', () => {
    expect(isNewEvent({}, now)).toBe(false);
  });
});
