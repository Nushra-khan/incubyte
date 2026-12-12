import type { BookingWithEvent } from '../api/types';
import { hasStarted } from './eventStatus';

const DAY_MS = 24 * 60 * 60 * 1000;
/** Countdowns are shown for events less than this many days away; further out, the date says enough. */
const COUNTDOWN_DAYS = 14;

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** "Today", "Tomorrow" or "In N days" for events in the next two weeks, by the viewer's calendar. */
export function departsIn(startsAt: string, now: Date): string | null {
  if (hasStarted(startsAt, now)) return null;
  const days = Math.round((startOfDay(new Date(startsAt)) - startOfDay(now)) / DAY_MS);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return days < COUNTDOWN_DAYS ? `In ${days} days` : null;
}

const startTime = (booking: BookingWithEvent) => new Date(booking.event.startsAt).getTime();

/** Upcoming: confirmed and not started, soonest first. Past: cancelled or started, latest event first. */
export function splitBookings(
  bookings: BookingWithEvent[],
  now: Date,
): { upcoming: BookingWithEvent[]; past: BookingWithEvent[] } {
  const isUpcoming = (b: BookingWithEvent) => b.status === 'CONFIRMED' && !hasStarted(b.event.startsAt, now);
  return {
    upcoming: bookings.filter(isUpcoming).sort((a, b) => startTime(a) - startTime(b)),
    past: bookings.filter((b) => !isUpcoming(b)).sort((a, b) => startTime(b) - startTime(a)),
  };
}

export function bookingSummary(bookings: BookingWithEvent[]): { bookings: number; tickets: number; totalPrice: number } {
  return {
    bookings: bookings.length,
    tickets: bookings.reduce((sum, b) => sum + b.tickets, 0),
    totalPrice: bookings.reduce((sum, b) => sum + b.totalPrice, 0),
  };
}
