import { describe, expect, it } from 'vitest';
import { makeBooking } from '../test/fixtures';
import { bookingSummary, departsIn, splitBookings } from './departures';

// Local times, so the calendar-day maths holds in any time zone.
const now = new Date(2027, 0, 10, 12, 0);
const at = (day: number, hour = 19) => new Date(2027, 0, day, hour, 0).toISOString();

describe('departsIn', () => {
  it('says Today for a later time on the same day', () => {
    expect(departsIn(at(10, 23), now)).toBe('Today');
  });

  it('says Tomorrow for the next calendar day, even if under 24 hours away', () => {
    expect(departsIn(at(11, 9), now)).toBe('Tomorrow');
  });

  it('counts calendar days up to two weeks ahead', () => {
    expect(departsIn(at(13), now)).toBe('In 3 days');
    expect(departsIn(at(23), now)).toBe('In 13 days');
  });

  it('says nothing for events two weeks or more away', () => {
    expect(departsIn(at(24), now)).toBeNull();
  });

  it('says nothing once the event has started', () => {
    expect(departsIn(at(10, 11), now)).toBeNull();
  });
});

describe('splitBookings', () => {
  const soon = makeBooking({ id: 'soon', event: { ...makeBooking().event, startsAt: at(12) } });
  const later = makeBooking({ id: 'later', event: { ...makeBooking().event, startsAt: at(20) } });
  const cancelled = makeBooking({ id: 'cancelled', status: 'CANCELLED', event: { ...makeBooking().event, startsAt: at(15) } });
  const past = makeBooking({ id: 'past', event: { ...makeBooking().event, startsAt: at(5) } });

  it('puts confirmed bookings for events still ahead in Upcoming, soonest first', () => {
    const { upcoming } = splitBookings([later, cancelled, past, soon], now);
    expect(upcoming.map((b) => b.id)).toEqual(['soon', 'later']);
  });

  it('puts cancelled bookings and events that have started in Past, most recent event first', () => {
    const { past: done } = splitBookings([later, past, cancelled, soon], now);
    expect(done.map((b) => b.id)).toEqual(['cancelled', 'past']);
  });
});

describe('bookingSummary', () => {
  it('totals tickets and money across bookings', () => {
    const summary = bookingSummary([
      makeBooking({ tickets: 2, totalPrice: 240000 }),
      makeBooking({ tickets: 1, totalPrice: 80000 }),
    ]);
    expect(summary).toEqual({ bookings: 2, tickets: 3, totalPrice: 320000 });
  });

  it('is all zeros for no bookings', () => {
    expect(bookingSummary([])).toEqual({ bookings: 0, tickets: 0, totalPrice: 0 });
  });
});
