import { beforeEach, describe, expect, it } from 'vitest';
import { auth, buildApp, createAdmin, createUser, request, resetDatabase } from '../helpers.js';

const { app, clock } = buildApp();
const START = new Date('2027-01-10T12:00:00Z');
let adminToken: string;
let riya: { id: string; token: string };
let arjun: { id: string; token: string };

async function createEvent(overrides: Record<string, unknown> = {}) {
  const res = await request(app)
    .post('/api/events')
    .set(auth(adminToken))
    .send({
      code: `EV-${Math.random().toString(36).slice(2, 7)}`,
      name: 'Rock Night Live',
      venue: 'Phoenix Arena',
      category: 'CONCERT',
      startsAt: '2027-02-14T14:00:00.000Z',
      ticketPrice: 120000,
      seatsAvailable: 10,
      ...overrides,
    });
  expect(res.status).toBe(201);
  return res.body as { id: string; seatsAvailable: number };
}

async function seatsOf(eventId: string): Promise<number> {
  const res = await request(app).get('/api/events').set(auth(adminToken));
  return res.body.find((e: { id: string }) => e.id === eventId).seatsAvailable;
}

const book = (eventId: string, token: string, body: unknown) =>
  request(app).post(`/api/events/${eventId}/book`).set(auth(token)).send(body as object);

const cancel = (bookingId: string, token: string) =>
  request(app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

beforeEach(async () => {
  clock.set(START);
  await resetDatabase();
  adminToken = (await createAdmin()).token;
  riya = await createUser({ name: 'Riya' });
  arjun = await createUser({ name: 'Arjun' });
});

describe('POST /api/events/:id/book', () => {
  it('stores the booking and reduces seats by the number of tickets', async () => {
    const event = await createEvent();
    const res = await book(event.id, riya.token, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      userId: riya.id,
      eventId: event.id,
      tickets: 2,
      totalPrice: 240000,
      status: 'CONFIRMED',
      bookedAt: START.toISOString(),
    });
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('allows booking every remaining seat', async () => {
    const event = await createEvent({ seatsAvailable: 3 });
    expect((await book(event.id, riya.token, { tickets: 3 })).status).toBe(201);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it.each([
    ['zero', { tickets: 0 }],
    ['a negative number', { tickets: -1 }],
    ['a decimal', { tickets: 2.5 }],
    ['a string', { tickets: '2' }],
    ['nothing', {}],
  ])('rejects %s tickets and leaves seats unchanged', async (_label, body) => {
    const event = await createEvent();
    const res = await book(event.id, riya.token, body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_TICKET_COUNT');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('rejects more tickets than seats available and leaves seats unchanged', async () => {
    const event = await createEvent({ seatsAvailable: 3 });
    const res = await book(event.id, riya.token, { tickets: 4 });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatchObject({ code: 'INSUFFICIENT_SEATS', message: expect.stringContaining('3') });
    expect(await seatsOf(event.id)).toBe(3);
  });

  it('rejects booking a sold-out event', async () => {
    const event = await createEvent({ seatsAvailable: 0 });
    const res = await book(event.id, riya.token, { tickets: 1 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');
  });

  it('rejects booking an event that has started', async () => {
    const event = await createEvent();
    clock.set(new Date('2027-02-14T14:00:00Z'));
    const res = await book(event.id, riya.token, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('returns 404 for an unknown event and 401 without a token', async () => {
    expect((await book('00000000-0000-0000-0000-000000000000', riya.token, { tickets: 1 })).status).toBe(404);
    const event = await createEvent();
    expect((await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 })).status).toBe(401);
  });

  it('never oversells when many people book the last seats at once', async () => {
    const event = await createEvent({ seatsAvailable: 5 });
    const users = await Promise.all(Array.from({ length: 10 }, () => createUser()));

    const results = await Promise.all(users.map((user) => book(event.id, user.token, { tickets: 1 })));

    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 409)).toHaveLength(5);
    expect(await seatsOf(event.id)).toBe(0);
  });
});

describe('GET /api/bookings/me', () => {
  it("lists only the caller's bookings, newest first, with event details", async () => {
    const first = await createEvent({ name: 'First' });
    const second = await createEvent({ name: 'Second' });
    await book(first.id, riya.token, { tickets: 1 });
    clock.set(new Date('2027-01-11T12:00:00Z'));
    await book(second.id, riya.token, { tickets: 2 });
    await book(first.id, arjun.token, { tickets: 1 });

    const res = await request(app).get('/api/bookings/me').set(auth(riya.token));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({ tickets: 2, event: { name: 'Second', venue: 'Phoenix Arena' } });
    expect(res.body[1]).toMatchObject({ tickets: 1, event: { name: 'First' } });
  });

  it('keeps the price paid even if the admin later changes the ticket price', async () => {
    const event = await createEvent({ ticketPrice: 100000 });
    await book(event.id, riya.token, { tickets: 2 });
    await request(app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ ticketPrice: 300000 });

    const res = await request(app).get('/api/bookings/me').set(auth(riya.token));
    expect(res.body[0].totalPrice).toBe(200000);
  });

  it('requires a logged-in user', async () => {
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels the booking and returns its tickets to the event', async () => {
    const event = await createEvent();
    const booking = (await book(event.id, riya.token, { tickets: 3 })).body;
    clock.set(new Date('2027-01-12T09:00:00Z'));

    const res = await cancel(booking.id, riya.token);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'CANCELLED', cancelledAt: '2027-01-12T09:00:00.000Z' });
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('only lets the person who booked cancel', async () => {
    const event = await createEvent();
    const booking = (await book(event.id, riya.token, { tickets: 3 })).body;

    const res = await cancel(booking.id, arjun.token);

    expect(res.status).toBe(403);
    expect(await seatsOf(event.id)).toBe(7);
  });

  it('cannot cancel the same booking twice', async () => {
    const event = await createEvent();
    const booking = (await book(event.id, riya.token, { tickets: 3 })).body;
    await cancel(booking.id, riya.token);

    const res = await cancel(booking.id, riya.token);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('returns tickets only once when two cancel requests arrive together', async () => {
    const event = await createEvent();
    const booking = (await book(event.id, riya.token, { tickets: 3 })).body;

    const results = await Promise.all([cancel(booking.id, riya.token), cancel(booking.id, riya.token)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await seatsOf(event.id)).toBe(10);
  });

  it('cannot cancel once the event has started', async () => {
    const event = await createEvent();
    const booking = (await book(event.id, riya.token, { tickets: 1 })).body;
    clock.set(new Date('2027-02-14T15:00:00Z'));

    const res = await cancel(booking.id, riya.token);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('returns 404 for an unknown booking', async () => {
    expect((await cancel('00000000-0000-0000-0000-000000000000', riya.token)).status).toBe(404);
    expect((await cancel('not-an-id', riya.token)).status).toBe(404);
  });
});
