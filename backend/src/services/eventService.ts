import { isPgError, PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION } from '../db/errors.js';
import { hasStarted } from '../domain/bookingRules.js';
import { Errors } from '../domain/errors.js';
import type { Clock } from '../lib/clock.js';
import type { Event, EventRepository } from '../repositories/eventRepository.js';
import type { CreateEventInput, SearchEventsInput, UpdateEventInput } from '../schemas/event.js';

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async create(input: CreateEventInput): Promise<Event> {
    this.assertInFuture(input.startsAt);
    try {
      return await this.events.create(input);
    } catch (error) {
      throw this.translate(error, input.code);
    }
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
    try {
      const event = await this.events.update(id, input);
      if (!event) throw Errors.notFound('Event');
      return event;
    } catch (error) {
      throw this.translate(error, input.code);
    }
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
