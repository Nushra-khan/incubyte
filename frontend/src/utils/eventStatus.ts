import type { BookingStatus } from '../api/types';

/** At or below this many seats, the board shows "N left" in the urgent colour. */
export const LOW_SEATS_THRESHOLD = 10;

export type Bookability = { canBook: true } | { canBook: false; reason: 'Sold out' | 'Started' };

export function hasStarted(startsAt: string, now: Date): boolean {
  return new Date(startsAt).getTime() <= now.getTime();
}

/**
 * Whether the Book button is enabled. The server enforces the same rules;
 * this only keeps people from trying something that will fail.
 */
export function bookability(event: { startsAt: string; seatsAvailable: number }, now: Date): Bookability {
  if (hasStarted(event.startsAt, now)) return { canBook: false, reason: 'Started' };
  if (event.seatsAvailable <= 0) return { canBook: false, reason: 'Sold out' };
  return { canBook: true };
}

export function seatsLabel(seats: number): { text: string; tone: 'normal' | 'low' | 'none' } {
  if (seats <= 0) return { text: 'Sold out', tone: 'none' };
  if (seats <= LOW_SEATS_THRESHOLD) return { text: `${seats} left`, tone: 'low' };
  return { text: String(seats), tone: 'normal' };
}

/** A booking can be cancelled while it is confirmed and its event has not started. */
export function canCancel(booking: { status: BookingStatus; event: { startsAt: string } }, now: Date): boolean {
  return booking.status === 'CONFIRMED' && !hasStarted(booking.event.startsAt, now);
}
