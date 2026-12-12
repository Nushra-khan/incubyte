import type pg from 'pg';
import { assertCanBook, assertCanCancel, assertValidTicketCount, calculateTotalPrice } from '../domain/bookingRules.js';
import { Errors } from '../domain/errors.js';
import type { Clock } from '../lib/clock.js';
import type {
  Booking,
  BookingRepository,
  BookingWithAttendee,
  BookingWithEvent,
} from '../repositories/bookingRepository.js';
import type { EventRepository } from '../repositories/eventRepository.js';

export type RunInTransaction = <T>(work: (client: pg.PoolClient) => Promise<T>) => Promise<T>;

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly clock: Clock,
    private readonly inTransaction: RunInTransaction,
  ) {}

  /**
   * Books tickets for an event.
   * The event row is locked for the whole transaction, so concurrent bookings are
   * checked one at a time and the event can never be oversold. If any rule fails,
   * the transaction rolls back and seats are left unchanged.
   */
  async book(userId: string, eventId: string, tickets: unknown): Promise<Booking> {
    // Checked before opening a transaction so invalid requests never touch the database.
    assertValidTicketCount(tickets);

    return this.inTransaction(async (tx) => {
      const event = await this.events.findByIdForUpdate(eventId, tx);
      if (!event) throw Errors.notFound('Event');

      const now = this.clock.now();
      assertCanBook(event, tickets, now);

      await this.events.removeSeats(eventId, tickets, tx);
      return this.bookings.create(
        {
          userId,
          eventId,
          tickets,
          // Price is snapshotted now, so later price changes never alter this booking.
          totalPrice: calculateTotalPrice(event.ticketPrice, tickets),
          bookedAt: now,
        },
        tx,
      );
    });
  }

  listForUser(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings.findByUser(userId);
  }

  /** For admins: who booked an event, with each person's name, email and photo. */
  async listForEvent(eventId: string): Promise<BookingWithAttendee[]> {
    if (!(await this.events.exists(eventId))) throw Errors.notFound('Event');
    return this.bookings.findByEvent(eventId);
  }

  /**
   * Cancels a booking and returns its tickets to the event.
   * The booking row is locked, so two simultaneous cancel requests cannot both return seats.
   */
  async cancel(userId: string, bookingId: string): Promise<Booking> {
    return this.inTransaction(async (tx) => {
      const booking = await this.bookings.findByIdForUpdate(bookingId, tx);
      if (!booking) throw Errors.notFound('Booking');

      const now = this.clock.now();
      assertCanCancel(booking, userId, booking.event.startsAt, now);

      const cancelled = await this.bookings.markCancelled(bookingId, now, tx);
      await this.events.addSeats(booking.eventId, booking.tickets, tx);
      return cancelled;
    });
  }
}
