import type { Queryable } from '../db/pool.js';
import type { CreateEventInput, EventCategory, SearchEventsInput, UpdateEventInput } from '../schemas/event.js';

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAt: Date;
  ticketPrice: number;
  seatsAvailable: number;
  organiserUrl: string | null;
  description: string | null;
  /** Set when an admin cancelled the event. Cancelled events leave the board and can't be booked. */
  cancelledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  starts_at: Date;
  ticket_price: number;
  seats_available: number;
  organiser_url: string | null;
  description: string | null;
  cancelled_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    organiserUrl: row.organiser_url,
    description: row.description,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Maps API field names to column names for updates. */
const columns: Record<keyof UpdateEventInput, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'starts_at',
  ticketPrice: 'ticket_price',
  organiserUrl: 'organiser_url',
  description: 'description',
};

/** Escapes LIKE wildcards so user input is matched literally. */
function likePattern(value: string): string {
  return `%${value.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

export class EventRepository {
  constructor(private readonly db: Queryable) {}

  async create(input: CreateEventInput): Promise<Event> {
    const { rows } = await this.db.query<EventRow>(
      `INSERT INTO events (code, name, venue, category, starts_at, ticket_price, seats_available, organiser_url, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        input.code,
        input.name,
        input.venue,
        input.category,
        input.startsAt,
        input.ticketPrice,
        input.seatsAvailable,
        input.organiserUrl ?? null,
        input.description || null,
      ],
    );
    return toEvent(rows[0]);
  }

  /** Upcoming events matching every given filter, soonest first. Cancelled events are left out. */
  async search(filters: SearchEventsInput, now: Date): Promise<Event[]> {
    const conditions = ['starts_at > $1', 'cancelled_at IS NULL'];
    const params: unknown[] = [now];
    const add = (sql: string, value: unknown) => {
      params.push(value);
      conditions.push(sql.replace('?', `$${params.length}`));
    };

    if (filters.name) add('name ILIKE ?', likePattern(filters.name));
    if (filters.venue) add('venue ILIKE ?', likePattern(filters.venue));
    if (filters.category) add('category = ?', filters.category);
    if (filters.dateFrom) add('starts_at >= ?', filters.dateFrom);
    if (filters.dateTo) add('starts_at <= ?', filters.dateTo);
    if (filters.minPrice !== undefined) add('ticket_price >= ?', filters.minPrice);
    if (filters.maxPrice !== undefined) add('ticket_price <= ?', filters.maxPrice);

    const { rows } = await this.db.query<EventRow>(
      `SELECT * FROM events WHERE ${conditions.join(' AND ')} ORDER BY starts_at ASC, name ASC`,
      params,
    );
    return rows.map(toEvent);
  }

  async update(id: string, input: UpdateEventInput): Promise<Event | null> {
    const entries = (Object.keys(columns) as (keyof UpdateEventInput)[])
      .filter((key) => input[key] !== undefined)
      .map((key) => [columns[key], input[key]] as const);

    const sets = entries.map(([column], i) => `${column} = $${i + 2}`);
    const { rows } = await this.db.query<EventRow>(
      `UPDATE events SET ${[...sets, 'updated_at = now()'].join(', ')} WHERE id = $1 RETURNING *`,
      [id, ...entries.map(([, value]) => value)],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    const result = await this.db.query('DELETE FROM events WHERE id = $1', [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async findById(id: string): Promise<Event | null> {
    const { rows } = await this.db.query<EventRow>('SELECT * FROM events WHERE id = $1', [id]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async exists(id: string): Promise<boolean> {
    const { rows } = await this.db.query('SELECT 1 FROM events WHERE id = $1', [id]);
    return rows.length > 0;
  }

  /** Loads an event and locks its row until the transaction ends, so seat checks cannot race. */
  async findByIdForUpdate(id: string, db: Queryable): Promise<Event | null> {
    const { rows } = await db.query<EventRow>('SELECT * FROM events WHERE id = $1 FOR UPDATE', [id]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async markCancelled(id: string, cancelledAt: Date, db: Queryable): Promise<Event> {
    const { rows } = await db.query<EventRow>(
      'UPDATE events SET cancelled_at = $2, updated_at = now() WHERE id = $1 RETURNING *',
      [id, cancelledAt],
    );
    return toEvent(rows[0]);
  }

  async removeSeats(id: string, seats: number, db: Queryable): Promise<void> {
    await db.query(
      'UPDATE events SET seats_available = seats_available - $2, updated_at = now() WHERE id = $1',
      [id, seats],
    );
  }

  /** Atomically increases seats. */
  async addSeats(id: string, seats: number, db: Queryable = this.db): Promise<Event | null> {
    const { rows } = await db.query<EventRow>(
      'UPDATE events SET seats_available = seats_available + $2, updated_at = now() WHERE id = $1 RETURNING *',
      [id, seats],
    );
    return rows[0] ? toEvent(rows[0]) : null;
  }
}
