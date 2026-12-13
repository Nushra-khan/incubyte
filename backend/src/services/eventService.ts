import { isPgError, PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION } from '../db/errors.js';
import { hasStarted } from '../domain/bookingRules.js';
import { Errors } from '../domain/errors.js';
import type { Clock } from '../lib/clock.js';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { Event, EventRepository } from '../repositories/eventRepository.js';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from '../schemas/event.js';
import type { RunInTransaction } from './bookingService.js';
import type { NotificationService } from './notificationService.js';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly notify: NotificationService,
    private readonly clock: Clock,
    private readonly inTransaction: RunInTransaction,
  ) {}

  async create(input: CreateEventInput): Promise<Event> {
    this.assertInFuture(input.startsAt);
    let event: Event;
    try {
      event = await this.events.create(input);
    } catch (error) {
      throw this.translate(error, input.code);
    }
    await this.notify.eventAdded(event);
    return event;
  }

  listUpcoming(): Promise<Event[]> {
    return this.events.search({}, this.clock.now());
  }

  search(filters: SearchEventsInput): Promise<Event[]> {
    return this.events.search(filters, this.clock.now());
  }

  async get(id: string): Promise<Event> {
    const event = await this.events.findById(id);
    if (!event) throw Errors.notFound('Event');
    return event;
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    if (input.startsAt) this.assertInFuture(input.startsAt);
    const before = await this.events.findById(id);
    if (!before) throw Errors.notFound('Event');
    let event: Event | null;
    try {
      event = await this.events.update(id, input);
    } catch (error) {
      throw this.translate(error, input.code);
    }
    if (!event) throw Errors.notFound('Event');
    await this.notify.eventUpdated(before, event);
    return event;
  }

  /**
   * Cancels an event: it leaves the board, every confirmed booking is cancelled, and the people
   * who booked are told. The event row is locked so a booking can't slip in at the same moment.
   */
  async cancel(id: string): Promise<Event> {
    return this.inTransaction(async (tx) => {
      const event = await this.events.findByIdForUpdate(id, tx);
      if (!event) throw Errors.notFound('Event');
      if (event.cancelledAt) throw Errors.eventCancelled();
      const now = this.clock.now();
      if (hasStarted(event.startsAt, now)) throw Errors.eventStarted();

      await this.notify.eventCancelled(event, tx);
      await this.bookings.cancelAllForEvent(id, now, tx);
      return this.events.markCancelled(id, now, tx);
    });
  }

  async delete(id: string): Promise<void> {
    try {
      if (!(await this.events.delete(id))) throw Errors.notFound('Event');
    } catch (error) {
      if (isPgError(error, PG_FOREIGN_KEY_VIOLATION)) throw Errors.eventHasBookings();
      throw error;
    }
  }

  async addSeats(id: string, seats: number): Promise<Event> {
    const event = await this.events.addSeats(id, seats);
    if (!event) throw Errors.notFound('Event');
    return event;
  }

  private assertInFuture(startsAt: Date): void {
    if (hasStarted(startsAt, this.clock.now())) {
      throw Errors.validation([{ field: 'startsAt', message: 'The event must start in the future.' }]);
    }
  }

  /** The database enforces unique codes, which also covers two admins saving at the same moment. */
  private translate(error: unknown, code?: string): unknown {
    if (isPgError(error, PG_UNIQUE_VIOLATION)) return Errors.eventCodeTaken(code ?? '');
    return error;
  }
}
