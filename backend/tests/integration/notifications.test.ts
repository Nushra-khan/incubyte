import { beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../../src/db/pool.js';
import { auth, buildApp, createAdmin, createUser, request, resetDatabase } from '../helpers.js';

const { app, clock } = buildApp();
const START = new Date('2027-01-10T12:00:00Z');
let admin: { id: string; token: string };
let riya: { id: string; token: string };
let arjun: { id: string; token: string };

async function createEvent(overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/events')
    .set(auth(admin.token))
    .send({
      code: `EV-${Math.random().toString(36).slice(2, 7)}`,
      name: 'Rock Night Live',
      venue: 'Phoenix Arena',
      category: 'CONCERT',
      startsAt: '2027-02-14T14:00:00.000Z',
      ticketPrice: 120000,
      seatsAvailable: 50,
      ...overrides,
    });
  expect(res.status).toBe(201);
  return res.body as { id: string; name: string };
}

interface NotificationBody {
  id: string;
  type: string;
  title: string;
  body: string;
  eventId: string | null;
  createdAt: string;
  readAt: string | null;
}

async function inbox(token: string): Promise<{ notifications: NotificationBody[]; unreadCount: number }> {
  const res = await request(app).get('/api/notifications').set(auth(token));
  expect(res.status).toBe(200);
  return res.body;
}

const types = async (token: string) => (await inbox(token)).notifications.map((n) => n.type);

const book = async (eventId: string, token: string, tickets: number) => {
  const res = await request(app).post(`/api/events/${eventId}/book`).set(auth(token)).send({ tickets });
  expect(res.status).toBe(201);
  return res.body as { id: string };
};

beforeEach(async () => {
  clock.set(START);
  await resetDatabase();
  admin = await createAdmin();
  riya = await createUser({ name: 'Riya' });
  arjun = await createUser({ name: 'Arjun' });
});

describe('GET /api/notifications', () => {
  it('needs a logged-in user', async () => {
    expect((await request(app).get('/api/notifications')).status).toBe(401);
  });

  it('starts empty', async () => {
    expect(await inbox(riya.token)).toEqual({ notifications: [], unreadCount: 0 });
  });
});

describe('new event added', () => {
  it('tells every user, but not the admins, about the new event', async () => {
    const event = await createEvent({ name: 'Jazz by the Bay', venue: 'NCPA' });

    for (const user of [riya, arjun]) {
      const { notifications, unreadCount } = await inbox(user.token);
      expect(unreadCount).toBe(1);
      expect(notifications[0]).toMatchObject({
        type: 'EVENT_ADDED',
        title: 'New event added',
        body: 'Jazz by the Bay at NCPA',
        eventId: event.id,
        createdAt: START.toISOString(),
        readAt: null,
      });
    }
    expect(await types(admin.token)).toEqual([]);
  });

  it('removes the alert when the event is deleted', async () => {
    const event = await createEvent();
    await request(app).delete(`/api/events/${event.id}`).set(auth(admin.token)).expect(204);
    expect(await types(riya.token)).toEqual([]);
  });
});

describe('reading notifications', () => {
  it('marks one notification as read', async () => {
    await createEvent();
    const [first] = (await inbox(riya.token)).notifications;

    const res = await request(app).post(`/api/notifications/${first.id}/read`).set(auth(riya.token));
    expect(res.status).toBe(204);

    const after = await inbox(riya.token);
    expect(after.unreadCount).toBe(0);
    expect(after.notifications[0].readAt).toBe(START.toISOString());
  });

  it("can't mark someone else's notification", async () => {
    await createEvent();
    const [riyas] = (await inbox(riya.token)).notifications;
    const res = await request(app).post(`/api/notifications/${riyas.id}/read`).set(auth(arjun.token));
    expect(res.status).toBe(404);
    expect((await inbox(riya.token)).unreadCount).toBe(1);
  });

  it('rejects an id that is not a uuid', async () => {
    const res = await request(app).post('/api/notifications/nope/read').set(auth(riya.token));
    expect(res.status).toBe(404);
  });

  it('marks everything as read at once', async () => {
    await createEvent();
    await createEvent();
    expect((await inbox(riya.token)).unreadCount).toBe(2);

    await request(app).post('/api/notifications/read-all').set(auth(riya.token)).expect(204);
    expect((await inbox(riya.token)).unreadCount).toBe(0);
    expect((await inbox(arjun.token)).unreadCount).toBe(2);
  });

  it('lists the newest first', async () => {
    await createEvent({ name: 'First' });
    clock.set(new Date(START.getTime() + 60_000));
    await createEvent({ name: 'Second' });
    const bodies = (await inbox(riya.token)).notifications.map((n) => n.body);
    expect(bodies).toEqual(['Second at Phoenix Arena', 'First at Phoenix Arena']);
  });
});

describe('your own bookings', () => {
  it('confirms a booking and a cancellation', async () => {
    const event = await createEvent();
    const booking = await book(event.id, riya.token, 2);
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(riya.token)).expect(200);

    const { notifications } = await inbox(riya.token);
    expect(notifications.map((n) => [n.type, n.body])).toEqual([
      ['BOOKING_CANCELLED', 'Your 2 tickets for Rock Night Live were cancelled.'],
      ['BOOKING_CONFIRMED', 'You booked 2 tickets for Rock Night Live.'],
      ['EVENT_ADDED', 'Rock Night Live at Phoenix Arena'],
    ]);
    expect(await types(arjun.token)).toEqual(['EVENT_ADDED']);
  });

  it('says "ticket" for one', async () => {
    const event = await createEvent();
    await book(event.id, riya.token, 1);
    expect((await inbox(riya.token)).notifications[0].body).toBe('You booked 1 ticket for Rock Night Live.');
  });
});

describe('admin alerts', () => {
  it('tells admins when someone books or cancels', async () => {
    const event = await createEvent();
    const booking = await book(event.id, riya.token, 3);
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(riya.token)).expect(200);

    const { notifications } = await inbox(admin.token);
    expect(notifications.map((n) => [n.type, n.body])).toEqual([
      ['ADMIN_CANCELLATION', 'Riya cancelled 3 tickets for Rock Night Live.'],
      ['ADMIN_BOOKING', 'Riya booked 3 tickets for Rock Night Live.'],
    ]);
  });
});

describe('event updated', () => {
  it('tells people with a booking when the date, venue or price changes', async () => {
    const event = await createEvent();
    await book(event.id, riya.token, 1);

    await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(admin.token))
      .send({ venue: 'Dome, NSCI', startsAt: '2027-02-15T14:00:00.000Z' })
      .expect(200);

    const [latest] = (await inbox(riya.token)).notifications;
    expect(latest).toMatchObject({
      type: 'EVENT_UPDATED',
      title: 'Event updated',
      body: 'Rock Night Live: the date and venue changed.',
      eventId: event.id,
    });
    expect(await types(arjun.token)).toEqual(['EVENT_ADDED']);
  });

  it('mentions a price change', async () => {
    const event = await createEvent();
    await book(event.id, riya.token, 1);
    await request(app).put(`/api/events/${event.id}`).set(auth(admin.token)).send({ ticketPrice: 99000 }).expect(200);
    expect((await inbox(riya.token)).notifications[0].body).toBe('Rock Night Live: the ticket price changed.');
  });

  it('stays quiet for other edits or for cancelled bookings', async () => {
    const event = await createEvent();
    const booking = await book(event.id, riya.token, 1);
    await book(event.id, arjun.token, 1);
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(riya.token)).expect(200);

    await request(app).put(`/api/events/${event.id}`).set(auth(admin.token)).send({ description: 'Bring earplugs' }).expect(200);
    expect(await types(arjun.token)).not.toContain('EVENT_UPDATED');

    await request(app).put(`/api/events/${event.id}`).set(auth(admin.token)).send({ venue: 'Elsewhere' }).expect(200);
    expect(await types(arjun.token)).toContain('EVENT_UPDATED');
    expect(await types(riya.token)).not.toContain('EVENT_UPDATED');
  });
});

describe('POST /api/events/:id/cancel (event cancelled)', () => {
  it('is for admins only', async () => {
    const event = await createEvent();
    expect((await request(app).post(`/api/events/${event.id}/cancel`).set(auth(riya.token))).status).toBe(403);
  });

  it('cancels the event and its bookings, and tells the people who booked', async () => {
    const event = await createEvent();
    const booking = await book(event.id, riya.token, 2);

    const res = await request(app).post(`/api/events/${event.id}/cancel`).set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.cancelledAt).toBe(START.toISOString());

    const mine = await request(app).get('/api/bookings/me').set(auth(riya.token));
    expect(mine.body.find((b: { id: string }) => b.id === booking.id).status).toBe('CANCELLED');

    expect((await inbox(riya.token)).notifications[0]).toMatchObject({
      type: 'EVENT_CANCELLED',
      title: 'Event cancelled',
      body: 'Rock Night Live has been cancelled. Your booking was cancelled too.',
      eventId: event.id,
    });
    expect(await types(arjun.token)).toEqual(['EVENT_ADDED']);
  });

  it('takes the event off the board and stops new bookings', async () => {
    const event = await createEvent();
    await request(app).post(`/api/events/${event.id}/cancel`).set(auth(admin.token)).expect(200);

    const list = await request(app).get('/api/events').set(auth(riya.token));
    expect(list.body.map((e: { id: string }) => e.id)).not.toContain(event.id);

    const res = await request(app).post(`/api/events/${event.id}/book`).set(auth(riya.token)).send({ tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CANCELLED');
  });

  it("can't cancel twice", async () => {
    const event = await createEvent();
    await request(app).post(`/api/events/${event.id}/cancel`).set(auth(admin.token)).expect(200);
    const res = await request(app).post(`/api/events/${event.id}/cancel`).set(auth(admin.token));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CANCELLED');
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .post('/api/events/00000000-0000-0000-0000-000000000000/cancel')
      .set(auth(admin.token));
    expect(res.status).toBe(404);
  });
});

describe('almost sold out', () => {
  it('tells people who have not booked when 10 or fewer seats are left, once', async () => {
    const event = await createEvent({ seatsAvailable: 14 });
    await book(event.id, arjun.token, 3); // 11 left: not yet
    expect(await types(riya.token)).not.toContain('ALMOST_SOLD_OUT');

    await book(event.id, arjun.token, 1); // 10 left
    const [latest] = (await inbox(riya.token)).notifications;
    expect(latest).toMatchObject({
      type: 'ALMOST_SOLD_OUT',
      title: 'Almost sold out',
      body: 'Only 10 seats left for Rock Night Live.',
      eventId: event.id,
    });
    expect(await types(arjun.token)).not.toContain('ALMOST_SOLD_OUT');

    await book(event.id, arjun.token, 1); // 9 left: no second alert
    expect((await types(riya.token)).filter((t) => t === 'ALMOST_SOLD_OUT')).toHaveLength(1);
  });

  it('stays quiet when the last seats sell out in one go', async () => {
    const event = await createEvent({ seatsAvailable: 12 });
    await book(event.id, arjun.token, 12);
    expect(await types(riya.token)).not.toContain('ALMOST_SOLD_OUT');
  });
});

describe('starting soon', () => {
  it('reminds you a day before an event you booked, once', async () => {
    const event = await createEvent({ startsAt: '2027-01-12T12:00:00.000Z' });
    await book(event.id, riya.token, 1);
    expect(await types(riya.token)).not.toContain('STARTING_SOON');

    clock.set(new Date('2027-01-11T13:00:00Z'));
    const { notifications } = await inbox(riya.token);
    expect(notifications[0]).toMatchObject({
      type: 'STARTING_SOON',
      title: 'Starting soon',
      body: 'Rock Night Live starts within 24 hours at Phoenix Arena.',
      eventId: event.id,
      createdAt: '2027-01-11T13:00:00.000Z',
    });

    expect((await types(riya.token)).filter((t) => t === 'STARTING_SOON')).toHaveLength(1);
    expect(await types(arjun.token)).not.toContain('STARTING_SOON');
  });

  it('skips cancelled bookings and events that have started', async () => {
    const soon = await createEvent({ startsAt: '2027-01-11T00:00:00.000Z' });
    const booking = await book(soon.id, riya.token, 1);
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(riya.token)).expect(200);

    const started = await createEvent({ startsAt: '2027-01-10T13:00:00.000Z' });
    await book(started.id, arjun.token, 1);
    clock.set(new Date('2027-01-10T14:00:00Z'));

    expect(await types(riya.token)).not.toContain('STARTING_SOON');
    expect(await types(arjun.token)).not.toContain('STARTING_SOON');
  });
});

describe('your data', () => {
  it('includes notifications in the data download', async () => {
    await createEvent();
    const res = await request(app).get('/api/users/me/export').set(auth(riya.token));
    expect(res.body.notifications).toHaveLength(1);
  });

  it('deletes notifications with the account', async () => {
    await createEvent();
    await request(app).delete('/api/users/me').set(auth(riya.token)).send({ password: 'password123' }).expect(204);
    const { rows } = await pool.query('SELECT count(*)::int AS n FROM notifications WHERE user_id = $1', [riya.id]);
    expect(rows[0].n).toBe(0);
  });
});
