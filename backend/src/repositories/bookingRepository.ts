import type { Queryable } from '../db/pool.js';
import type { BookingStatus } from '../domain/bookingRules.js';
import type { EventCategory } from '../schemas/event.js';

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
  bookedAt: Date;
  cancelledAt: Date | null;
}

/** The event fields shown next to a booking in "My Bookings". */
export interface BookingEventSummary {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
}

export interface BookingWithEvent extends Booking {
  event: BookingEventSummary;
}

/** Who made a booking, as shown to the admin: never the password hash. */
export interface BookingAttendee {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
}

export interface BookingWithAttendee extends Booking {
  user: BookingAttendee;
}

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  status: BookingStatus;
  booked_at: Date;
  cancelled_at: Date | null;
}

interface BookingWithEventRow extends BookingRow {
  event_code: string;
  event_name: string;
  event_venue: string;
  event_category: EventCategory;
  event_starts_at: Date;
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
  };
}

function toBookingWithEvent(row: BookingWithEventRow): BookingWithEvent {
  return {
    ...toBooking(row),
    event: {
      id: row.event_id,
      code: row.event_code,
      name: row.event_name,
      venue: row.event_venue,
      category: row.event_category,
      startsAt: row.event_starts_at,
    },
  };
}

const WITH_EVENT = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue,
         e.category AS event_category, e.starts_at AS event_starts_at
  FROM bookings b JOIN events e ON e.id = b.event_id`;

export class BookingRepository {
  constructor(private readonly db: Queryable) {}

  async create(
    input: { userId: string; eventId: string; tickets: number; totalPrice: number; bookedAt: Date },
    db: Queryable = this.db,
  ): Promise<Booking> {
    const { rows } = await db.query<BookingRow>(
      `INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [input.userId, input.eventId, input.tickets, input.totalPrice, input.bookedAt],
    );
    return toBooking(rows[0]);
  }

  /** Every booking for an event with the person who made it, newest first. */
  async findByEvent(eventId: string): Promise<BookingWithAttendee[]> {
    const { rows } = await this.db.query<BookingRow & { user_name: string; user_email: string; user_avatar: string | null }>(
      `SELECT b.*, u.name AS user_name, u.email AS user_email, u.avatar AS user_avatar
       FROM bookings b JOIN users u ON u.id = b.user_id
       WHERE b.event_id = $1
       ORDER BY b.booked_at DESC, b.id`,
      [eventId],
    );
    return rows.map((row) => ({
      ...toBooking(row),
      user: { id: row.user_id, name: row.user_name, email: row.user_email, avatar: row.user_avatar },
    }));
  }

  async findByUser(userId: string): Promise<BookingWithEvent[]> {
    const { rows } = await this.db.query<BookingWithEventRow>(
      `${WITH_EVENT} WHERE b.user_id = $1 ORDER BY b.booked_at DESC, b.id`,
      [userId],
    );
    return rows.map(toBookingWithEvent);
  }

  /** Loads a booking with its event and locks the booking row until the transaction ends. */
  async findByIdForUpdate(id: string, db: Queryable): Promise<BookingWithEvent | null> {
    const { rows } = await db.query<BookingWithEventRow>(`${WITH_EVENT} WHERE b.id = $1 FOR UPDATE OF b`, [id]);
    return rows[0] ? toBookingWithEvent(rows[0]) : null;
  }

  async markCancelled(id: string, cancelledAt: Date, db: Queryable): Promise<Booking> {
    const { rows } = await db.query<BookingRow>(
      `UPDATE bookings SET status = 'CANCELLED', cancelled_at = $2 WHERE id = $1 RETURNING *`,
      [id, cancelledAt],
    );
    return toBooking(rows[0]);
  }

  /** Cancels every confirmed booking for an event (when the event itself is cancelled). */
  async cancelAllForEvent(eventId: string, cancelledAt: Date, db: Queryable): Promise<number> {
    const result = await db.query(
      `UPDATE bookings SET status = 'CANCELLED', cancelled_at = $2 WHERE event_id = $1 AND status = 'CONFIRMED'`,
      [eventId, cancelledAt],
    );
    return result.rowCount ?? 0;
  }

  /**
   * Cancels the user's confirmed bookings for events that haven't started and returns their seats.
   * The bookings and their events are locked first, like a normal cancel, so seats can't be counted twice.
   */
  async cancelUpcomingForUser(userId: string, now: Date, db: Queryable): Promise<number> {
    const { rows } = await db.query<{ id: string; event_id: string; tickets: number }>(
      `SELECT b.id, b.event_id, b.tickets
       FROM bookings b JOIN events e ON e.id = b.event_id
       WHERE b.user_id = $1 AND b.status = 'CONFIRMED' AND e.starts_at > $2
       ORDER BY e.id
       FOR UPDATE OF b, e`,
      [userId, now],
    );
    for (const row of rows) {
      await db.query(`UPDATE bookings SET status = 'CANCELLED', cancelled_at = $2 WHERE id = $1`, [row.id, now]);
      await db.query('UPDATE events SET seats_available = seats_available + $2, updated_at = now() WHERE id = $1', [row.event_id, row.tickets]);
    }
    return rows.length;
  }
}
