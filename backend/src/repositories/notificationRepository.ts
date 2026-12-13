import type { Queryable } from '../db/pool.js';

export const NOTIFICATION_TYPES = [
  'EVENT_ADDED',
  'EVENT_UPDATED',
  'EVENT_CANCELLED',
  'BOOKING_CONFIRMED',
  'BOOKING_CANCELLED',
  'ALMOST_SOLD_OUT',
  'STARTING_SOON',
  'ADMIN_BOOKING',
  'ADMIN_CANCELLATION',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  eventId: string | null;
  createdAt: Date;
  readAt: Date | null;
}

interface NotificationRow {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  event_id: string | null;
  created_at: Date;
  read_at: Date | null;
}

const toNotification = (row: NotificationRow): Notification => ({
  id: row.id,
  type: row.type,
  title: row.title,
  body: row.body,
  eventId: row.event_id,
  createdAt: row.created_at,
  readAt: row.read_at,
});

/** What a notification says. The same message can go to many people at once. */
export interface NotificationMessage {
  type: NotificationType;
  title: string;
  body: string;
  eventId: string | null;
  createdAt: Date;
}

/** Who receives a message, chosen in SQL so a fan-out to every user is a single insert. */
export type Audience =
  | { kind: 'user'; userId: string }
  /** Every active account that is not an admin. */
  | { kind: 'allUsers' }
  /** Every active admin. */
  | { kind: 'admins' }
  /** People with a confirmed booking for the event. */
  | { kind: 'bookedFor'; eventId: string }
  /** Active non-admin accounts without a confirmed booking for the event. */
  | { kind: 'notBookedFor'; eventId: string };

function audienceQuery(audience: Audience, firstParam: number): { sql: string; params: unknown[] } {
  const p = `$${firstParam}`;
  switch (audience.kind) {
    case 'user':
      return { sql: `SELECT ${p}::uuid AS id`, params: [audience.userId] };
    case 'allUsers':
      return { sql: `SELECT id FROM users WHERE role = 'USER' AND deleted_at IS NULL`, params: [] };
    case 'admins':
      return { sql: `SELECT id FROM users WHERE role = 'ADMIN' AND deleted_at IS NULL`, params: [] };
    case 'bookedFor':
      return {
        sql: `SELECT DISTINCT user_id AS id FROM bookings WHERE event_id = ${p} AND status = 'CONFIRMED'`,
        params: [audience.eventId],
      };
    case 'notBookedFor':
      return {
        sql: `SELECT u.id FROM users u
              WHERE u.role = 'USER' AND u.deleted_at IS NULL
                AND NOT EXISTS (
                  SELECT 1 FROM bookings b
                  WHERE b.user_id = u.id AND b.event_id = ${p} AND b.status = 'CONFIRMED'
                )`,
        params: [audience.eventId],
      };
  }
}

/** How many notifications the bell lists. Older ones are kept but not shown. */
export const NOTIFICATION_LIST_LIMIT = 50;

export class NotificationRepository {
  constructor(private readonly db: Queryable) {}

  /**
   * Sends one message to everyone in the audience. Messages that may only be sent once per
   * person and event (see the unique index) are skipped for people who already have one.
   */
  async send(message: NotificationMessage, audience: Audience, db: Queryable = this.db): Promise<void> {
    const recipients = audienceQuery(audience, 6);
    await db.query(
      `INSERT INTO notifications (user_id, type, title, body, event_id, created_at)
       SELECT r.id, $1, $2, $3, $4, $5 FROM (${recipients.sql}) r
       ON CONFLICT DO NOTHING`,
      [message.type, message.title, message.body, message.eventId, message.createdAt, ...recipients.params],
    );
  }

  async listForUser(userId: string, limit = NOTIFICATION_LIST_LIMIT): Promise<Notification[]> {
    const { rows } = await this.db.query<NotificationRow>(
      `SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC, seq DESC LIMIT $2`,
      [userId, limit],
    );
    return rows.map(toNotification);
  }

  async countUnread(userId: string): Promise<number> {
    const { rows } = await this.db.query<{ n: number }>(
      'SELECT count(*)::int AS n FROM notifications WHERE user_id = $1 AND read_at IS NULL',
      [userId],
    );
    return rows[0].n;
  }

  /** Marks one of the user's notifications read. False if it isn't theirs or doesn't exist. */
  async markRead(userId: string, id: string, readAt: Date): Promise<boolean> {
    const result = await this.db.query(
      `UPDATE notifications SET read_at = COALESCE(read_at, $3) WHERE id = $1 AND user_id = $2`,
      [id, userId, readAt],
    );
    return (result.rowCount ?? 0) > 0;
  }

  async markAllRead(userId: string, readAt: Date): Promise<void> {
    await this.db.query('UPDATE notifications SET read_at = $2 WHERE user_id = $1 AND read_at IS NULL', [userId, readAt]);
  }

  /**
   * Reminds the user about each confirmed booking whose event starts within the window.
   * Runs when the bell is opened, so no background job is needed; the unique index keeps it to one each.
   */
  async sendStartingSoonReminders(userId: string, now: Date, windowMs: number): Promise<void> {
    await this.db.query(
      `INSERT INTO notifications (user_id, type, title, body, event_id, created_at)
       SELECT DISTINCT b.user_id, 'STARTING_SOON'::notification_type, 'Starting soon',
              e.name || ' starts within 24 hours at ' || e.venue || '.', e.id, $2::timestamptz
       FROM bookings b JOIN events e ON e.id = b.event_id
       WHERE b.user_id = $1 AND b.status = 'CONFIRMED' AND e.cancelled_at IS NULL
         AND e.starts_at > $2 AND e.starts_at <= $3
       ON CONFLICT DO NOTHING`,
      [userId, now, new Date(now.getTime() + windowMs)],
    );
  }

  async deleteForUser(userId: string, db: Queryable = this.db): Promise<void> {
    await db.query('DELETE FROM notifications WHERE user_id = $1', [userId]);
  }
}
