import { Errors } from '../domain/errors.js';
import type { Queryable } from '../db/pool.js';
import type { Clock } from '../lib/clock.js';
import type { Event } from '../repositories/eventRepository.js';
import type { Notification, NotificationRepository } from '../repositories/notificationRepository.js';

/** At or below this many seats an event counts as almost sold out (the board shows "N left" from here too). */
export const ALMOST_SOLD_OUT_SEATS = 10;

/** "Starting soon" reminders go out this long before an event you booked. */
export const STARTING_SOON_WINDOW_MS = 24 * 60 * 60 * 1000;

const tickets = (n: number) => `${n} ${n === 1 ? 'ticket' : 'tickets'}`;

/** The event fields a notification needs. */
type EventSummary = Pick<Event, 'id' | 'name' | 'venue'>;

/** Writes in-app notifications when something happens, and serves the bell. Nothing is emailed. */
export class NotificationService {
  constructor(
    private readonly notifications: NotificationRepository,
    private readonly clock: Clock,
  ) {}

  async list(userId: string): Promise<{ notifications: Notification[]; unreadCount: number }> {
    await this.notifications.sendStartingSoonReminders(userId, this.clock.now(), STARTING_SOON_WINDOW_MS);
    const [notifications, unreadCount] = await Promise.all([
      this.notifications.listForUser(userId),
      this.notifications.countUnread(userId),
    ]);
    return { notifications, unreadCount };
  }

  async markRead(userId: string, id: string): Promise<void> {
    if (!(await this.notifications.markRead(userId, id, this.clock.now()))) throw Errors.notFound('Notification');
  }

  markAllRead(userId: string): Promise<void> {
    return this.notifications.markAllRead(userId, this.clock.now());
  }

  /** Everyone (except admins, who added it) hears about a new event. */
  eventAdded(event: EventSummary): Promise<void> {
    return this.notifications.send(
      this.message('EVENT_ADDED', 'New event added', `${event.name} at ${event.venue}`, event.id),
      { kind: 'allUsers' },
    );
  }

  /** People with a booking hear when the date, venue or price changes. Other edits stay quiet. */
  async eventUpdated(before: Event, after: Event): Promise<void> {
    const changed = [
      before.startsAt.getTime() !== after.startsAt.getTime() && 'date',
      before.venue !== after.venue && 'venue',
      before.ticketPrice !== after.ticketPrice && 'ticket price',
    ].filter((part): part is string => Boolean(part));
    if (changed.length === 0) return;

    const list = changed.length === 1 ? changed[0] : `${changed.slice(0, -1).join(', ')} and ${changed.at(-1)}`;
    await this.notifications.send(
      this.message('EVENT_UPDATED', 'Event updated', `${after.name}: the ${list} changed.`, after.id),
      { kind: 'bookedFor', eventId: after.id },
    );
  }

  /** Call before the bookings are cancelled, so the people who booked can still be found. */
  eventCancelled(event: EventSummary, db: Queryable): Promise<void> {
    return this.notifications.send(
      this.message(
        'EVENT_CANCELLED',
        'Event cancelled',
        `${event.name} has been cancelled. Your booking was cancelled too.`,
        event.id,
      ),
      { kind: 'bookedFor', eventId: event.id },
      db,
    );
  }

  async booked(
    booking: { userId: string; userName: string; tickets: number },
    event: EventSummary & { seatsBefore: number; seatsAfter: number },
    db: Queryable,
  ): Promise<void> {
    await this.notifications.send(
      this.message('BOOKING_CONFIRMED', 'Booking confirmed', `You booked ${tickets(booking.tickets)} for ${event.name}.`, event.id),
      { kind: 'user', userId: booking.userId },
      db,
    );
    await this.notifications.send(
      this.message('ADMIN_BOOKING', 'New booking', `${booking.userName} booked ${tickets(booking.tickets)} for ${event.name}.`, event.id),
      { kind: 'admins' },
      db,
    );

    // Only when this booking crosses the line, and not when it takes the very last seats.
    const crossed = event.seatsBefore > ALMOST_SOLD_OUT_SEATS && event.seatsAfter <= ALMOST_SOLD_OUT_SEATS;
    if (crossed && event.seatsAfter > 0) {
      await this.notifications.send(
        this.message(
          'ALMOST_SOLD_OUT',
          'Almost sold out',
          `Only ${event.seatsAfter} ${event.seatsAfter === 1 ? 'seat' : 'seats'} left for ${event.name}.`,
          event.id,
        ),
        { kind: 'notBookedFor', eventId: event.id },
        db,
      );
    }
  }

  async bookingCancelled(
    booking: { userId: string; userName: string; tickets: number },
    event: EventSummary,
    db: Queryable,
  ): Promise<void> {
    await this.notifications.send(
      this.message(
        'BOOKING_CANCELLED',
        'Booking cancelled',
        `Your ${tickets(booking.tickets)} for ${event.name} ${booking.tickets === 1 ? 'was' : 'were'} cancelled.`,
        event.id,
      ),
      { kind: 'user', userId: booking.userId },
      db,
    );
    await this.notifications.send(
      this.message(
        'ADMIN_CANCELLATION',
        'Booking cancelled',
        `${booking.userName} cancelled ${tickets(booking.tickets)} for ${event.name}.`,
        event.id,
      ),
      { kind: 'admins' },
      db,
    );
  }

  private message(type: Notification['type'], title: string, body: string, eventId: string | null) {
    return { type, title, body, eventId, createdAt: this.clock.now() };
  }
}
