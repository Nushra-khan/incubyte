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
}
