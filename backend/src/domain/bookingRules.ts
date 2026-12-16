import { Errors } from './errors.js';

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

/**
 * Total price is always computed on the server from the event's current price (stored in paise).
 * The ticket count is checked here too, so a fractional or negative count can never produce a price.
 */
export function calculateTotalPrice(ticketPrice: number, tickets: number): number {
  assertValidTicketCount(tickets);
  return ticketPrice * tickets;
}

/** An event counts as started from its start time onwards. */
export function hasStarted(startsAt: Date, now: Date): boolean {
  return startsAt.getTime() <= now.getTime();
}

/** A ticket count must be a whole number of at least 1 (a string such as "2" is not accepted). */
export function assertValidTicketCount(tickets: unknown): asserts tickets is number {
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw Errors.invalidTicketCount();
  }
}

/**
 * Business rules for booking: a whole number of tickets of at least 1,
 * no more than the seats available, and only for events that have not started.
 */
export function assertCanBook(
  event: { startsAt: Date; seatsAvailable: number },
  tickets: number,
  now: Date,
): void {
  assertValidTicketCount(tickets);
  if (hasStarted(event.startsAt, now)) throw Errors.eventStarted();
  if (tickets > event.seatsAvailable) throw Errors.insufficientSeats(event.seatsAvailable);
}

/**
 * Business rules for cancelling: only the user who made the booking,
 * only once, and only before the event starts.
 */
export function assertCanCancel(
  booking: { userId: string; status: BookingStatus },
  requesterId: string,
  eventStartsAt: Date,
  now: Date,
): void {
  if (booking.userId !== requesterId) throw Errors.forbidden('Only the person who made this booking can cancel it.');
  if (booking.status === 'CANCELLED') throw Errors.alreadyCancelled();
  if (hasStarted(eventStartsAt, now)) throw Errors.eventStarted();
}
