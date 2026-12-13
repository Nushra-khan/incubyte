-- An event can be cancelled by an admin. It stays stored (its bookings point at it) but leaves the board.
ALTER TABLE events ADD COLUMN cancelled_at TIMESTAMPTZ;

-- In-app notifications shown under the bell. Each row belongs to one person.
-- Title and body are written when the notification is made, so they read the same later
-- even if the event is renamed. Notifications about a deleted event go with it.
CREATE TYPE notification_type AS ENUM (
  'EVENT_ADDED',
  'EVENT_UPDATED',
  'EVENT_CANCELLED',
  'BOOKING_CONFIRMED',
  'BOOKING_CANCELLED',
  'ALMOST_SOLD_OUT',
  'STARTING_SOON',
  'ADMIN_BOOKING',
  'ADMIN_CANCELLATION'
);

CREATE TABLE notifications (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  type       notification_type NOT NULL,
  event_id   UUID REFERENCES events (id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  read_at    TIMESTAMPTZ,
  -- Insertion order, so notifications made at the same moment still list newest first.
  seq        BIGINT GENERATED ALWAYS AS IDENTITY
);

CREATE INDEX notifications_user_created_idx ON notifications (user_id, created_at DESC, seq DESC);

-- "Almost sold out" and "Starting soon" are sent at most once per person per event.
CREATE UNIQUE INDEX notifications_once_per_event_idx ON notifications (user_id, event_id, type)
  WHERE type IN ('ALMOST_SOLD_OUT', 'STARTING_SOON');
