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
import type { UserRepository } from '../repositories/userRepository.js';
import type { NotificationService } from './notificationService.js';

export type RunInTransaction = <T>(work: (client: pg.PoolClient) => Promise<T>) => Promise<T>;

export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly users: Pick<UserRepository, 'findById'>,
    private readonly notify: NotificationService,
    private readonly clock: Clock,
    private readonly inTransaction: RunInTransaction,
  ) {}

  private async nameOf(userId: string): Promise<string> {
    return (await this.users.findById(userId))?.name ?? 'Someone';
  }

  /**
   * Books tickets for an event.
   * The event row is locked for the whole transaction, so concurrent bookings are
   * checked one at a time and the event can never be oversold. If any rule fails,
   * the transaction rolls back and seats are left unchanged.
   */
  async book(userId: string, eventId: string, tickets: unknown): Promise<Booking> {
    // Checked before opening a transaction so invalid requests never touch the database.
    assertValidTicketCount(tickets);
    // Looked up before the transaction so it never waits for a second pool connection.
    const userName = await this.nameOf(userId);

    return this.inTransaction(async (tx) => {
      const event = await this.events.findByIdForUpdate(eventId, tx);
      if (!event) throw Errors.notFound('Event');

      const now = this.clock.now();
      assertCanBook(event, tickets, now);

      await this.events.removeSeats(eventId, tickets, tx);
      const booking = await this.bookings.create(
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
      await this.notify.booked(
        { userId, userName, tickets },
        { ...event, seatsBefore: event.seatsAvailable, seatsAfter: event.seatsAvailable - tickets },
        tx,
      );
      return booking;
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
    const userName = await this.nameOf(userId);
    return this.inTransaction(async (tx) => {
      const booking = await this.bookings.findByIdForUpdate(bookingId, tx);
      if (!booking) throw Errors.notFound('Booking');

      const now = this.clock.now();
      assertCanCancel(booking, userId, booking.event.startsAt, now);

      const cancelled = await this.bookings.markCancelled(bookingId, now, tx);
      await this.events.addSeats(booking.eventId, booking.tickets, tx);
      await this.notify.bookingCancelled(
        { userId, userName, tickets: booking.tickets },
        booking.event,
        tx,
      );
      return cancelled;
    });
  }
}
