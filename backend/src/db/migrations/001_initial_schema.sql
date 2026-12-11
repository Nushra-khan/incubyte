-- Users, events and bookings.
-- Money is stored in minor units (paise) as integers to avoid floating point errors.
-- CHECK constraints are a last line of defence: even if application code had a bug,
-- the database refuses negative seats or zero-ticket bookings.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE user_role AS ENUM ('USER', 'ADMIN');
CREATE TYPE event_category AS ENUM ('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE');
CREATE TYPE booking_status AS ENUM ('CONFIRMED', 'CANCELLED');

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          user_role NOT NULL DEFAULT 'USER',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  venue           TEXT NOT NULL,
  category        event_category NOT NULL,
  starts_at       TIMESTAMPTZ NOT NULL,
  ticket_price    INTEGER NOT NULL CHECK (ticket_price >= 0),
  seats_available INTEGER NOT NULL CHECK (seats_available >= 0),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX events_starts_at_idx ON events (starts_at);

CREATE TABLE bookings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES users (id),
  -- RESTRICT keeps booking records: an event with bookings cannot be deleted.
  event_id     UUID NOT NULL REFERENCES events (id) ON DELETE RESTRICT,
  tickets      INTEGER NOT NULL CHECK (tickets >= 1),
  total_price  INTEGER NOT NULL CHECK (total_price >= 0),
  status       booking_status NOT NULL DEFAULT 'CONFIRMED',
  booked_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ
);

CREATE INDEX bookings_user_id_idx ON bookings (user_id);
