import { beforeEach, describe, expect, it } from 'vitest';
import { pool } from '../../src/db/pool.js';
import { auth, buildApp, createAdmin, createUser, request, resetDatabase } from '../helpers.js';

const { app, clock } = buildApp();
let adminToken: string;
let userToken: string;

// The test clock starts at 2027-01-10T12:00:00Z.
const newEvent = (overrides: Record<string, unknown> = {}) => ({
  code: 'CNC-001',
  name: 'Rock Night Live',
  venue: 'Phoenix Arena, Mumbai',
  category: 'CONCERT',
  startsAt: '2027-02-14T14:00:00.000Z',
  ticketPrice: 120000,
  seatsAvailable: 100,
  ...overrides,
});

async function createEvent(overrides: Record<string, unknown> = {}) {
  const res = await request(app).post('/api/events').set(auth(adminToken)).send(newEvent(overrides));
  expect(res.status).toBe(201);
  return res.body;
}

beforeEach(async () => {
  clock.set(new Date('2027-01-10T12:00:00Z'));
  await resetDatabase();
  adminToken = (await createAdmin()).token;
  userToken = (await createUser()).token;
});

describe('POST /api/events', () => {
  it('lets an admin create an event with every required field', async () => {
    const res = await request(app).post('/api/events').set(auth(adminToken)).send(newEvent());

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      code: 'CNC-001',
      name: 'Rock Night Live',
      venue: 'Phoenix Arena, Mumbai',
      category: 'CONCERT',
      startsAt: '2027-02-14T14:00:00.000Z',
      ticketPrice: 120000,
      seatsAvailable: 100,
    });
    expect(res.body.id).toEqual(expect.any(String));
  });

  it('stores event codes in upper case', async () => {
    const event = await createEvent({ code: 'cnc-002' });
    expect(event.code).toBe('CNC-002');
  });

  it('rejects a duplicate event code with a clear error', async () => {
    await createEvent();
    const res = await request(app)
      .post('/api/events')
      .set(auth(adminToken))
      .send(newEvent({ code: 'cnc-001', name: 'Another' }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
    expect(res.body.error.message).toContain('CNC-001');
  });

  it('is admin only', async () => {
    const asUser = await request(app).post('/api/events').set(auth(userToken)).send(newEvent());
    const anonymous = await request(app).post('/api/events').send(newEvent());

    expect(asUser.status).toBe(403);
    expect(anonymous.status).toBe(401);
  });

  it.each([
    ['a negative price', { ticketPrice: -1 }],
    ['a decimal price', { ticketPrice: 10.5 }],
    ['negative seats', { seatsAvailable: -5 }],
    ['an unknown category', { category: 'OPERA' }],
    ['a missing name', { name: '' }],
    ['a date in the past', { startsAt: '2027-01-01T10:00:00.000Z' }],
    ['a date without a time zone', { startsAt: '2027-02-14 14:00' }],
  ])('rejects %s', async (_label, overrides) => {
    const res = await request(app).post('/api/events').set(auth(adminToken)).send(newEvent(overrides));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/events', () => {
  it('requires a logged-in user', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('lists only upcoming events, soonest first', async () => {
    await createEvent({ code: 'LATER', startsAt: '2027-03-01T10:00:00.000Z' });
    await createEvent({ code: 'SOON', startsAt: '2027-01-20T10:00:00.000Z' });
    await createEvent({ code: 'PAST', startsAt: '2027-01-11T10:00:00.000Z' });
    clock.set(new Date('2027-01-12T00:00:00Z'));

    const res = await request(app).get('/api/events').set(auth(userToken));

    expect(res.status).toBe(200);
    expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await createEvent({ code: 'ROCK', name: 'Rock Night Live', venue: 'Phoenix Arena', category: 'CONCERT', ticketPrice: 120000, startsAt: '2027-02-14T14:00:00.000Z' });
    await createEvent({ code: 'DEV', name: 'DevCon India', venue: 'Bangalore Expo', category: 'CONFERENCE', ticketPrice: 500000, startsAt: '2027-03-20T04:00:00.000Z' });
    await createEvent({ code: 'IPL', name: 'Cricket Final', venue: 'Wankhede Stadium', category: 'SPORTS', ticketPrice: 250000, startsAt: '2027-04-28T14:00:00.000Z' });
  });

  const search = (query: Record<string, string>) =>
    request(app).get('/api/events/search').query(query).set(auth(userToken));
  const codes = (res: { body: { code: string }[] }) => res.body.map((e) => e.code);

  it('matches part of the name, ignoring case', async () => {
    expect(codes(await search({ name: 'rock' }))).toEqual(['ROCK']);
  });

  it('matches part of the venue', async () => {
    expect(codes(await search({ venue: 'stadium' }))).toEqual(['IPL']);
  });

  it('filters by category', async () => {
    expect(codes(await search({ category: 'CONFERENCE' }))).toEqual(['DEV']);
  });

  it('filters by an inclusive date range', async () => {
    const res = await search({ dateFrom: '2027-02-14T14:00:00.000Z', dateTo: '2027-03-20T04:00:00.000Z' });
    expect(codes(res)).toEqual(['ROCK', 'DEV']);
  });

  it('filters by an inclusive price range', async () => {
    expect(codes(await search({ minPrice: '120000', maxPrice: '250000' }))).toEqual(['ROCK', 'IPL']);
  });

  it('combines filters', async () => {
    expect(codes(await search({ minPrice: '200000', category: 'SPORTS' }))).toEqual(['IPL']);
  });

  it('returns every upcoming event when no filters are given', async () => {
    expect(codes(await search({}))).toEqual(['ROCK', 'DEV', 'IPL']);
  });

  it('never returns events that have started', async () => {
    clock.set(new Date('2027-03-01T00:00:00Z'));
    expect(codes(await search({}))).toEqual(['DEV', 'IPL']);
  });

  it.each([
    ['an unknown category', { category: 'OPERA' }],
    ['a reversed price range', { minPrice: '500', maxPrice: '100' }],
    ['a reversed date range', { dateFrom: '2027-03-01T00:00:00Z', dateTo: '2027-02-01T00:00:00Z' }],
    ['a non-numeric price', { minPrice: 'cheap' }],
  ])('rejects %s', async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
  });
});

describe('GET /api/events/:id', () => {
  it('returns one event with its description', async () => {
    const event = await createEvent({ description: 'An evening of classic rock covers.\nDoors open at 7 pm.' });
    const res = await request(app).get(`/api/events/${event.id}`).set(auth(userToken));

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, name: 'Rock Night Live', description: 'An evening of classic rock covers.\nDoors open at 7 pm.' });
  });

  it('has an empty description unless the admin writes one', async () => {
    const event = await createEvent();
    expect(event.description).toBeNull();
  });

  it('rejects a description over 2000 characters', async () => {
    const res = await request(app).post('/api/events').set(auth(adminToken)).send(newEvent({ description: 'a'.repeat(2001) }));
    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown event and 401 when logged out', async () => {
    const missing = await request(app).get('/api/events/00000000-0000-4000-8000-000000000000').set(auth(userToken));
    const anonymous = await request(app).get('/api/events/00000000-0000-4000-8000-000000000000');
    expect(missing.status).toBe(404);
    expect(anonymous.status).toBe(401);
  });
});

describe("an event's organiser link", () => {
  it('is empty unless the admin sets one', async () => {
    const event = await createEvent();
    expect(event.organiserUrl).toBeNull();
  });

  it('is stored when the admin gives an https link', async () => {
    const event = await createEvent({ organiserUrl: 'https://www.ncpamumbai.com/' });
    expect(event.organiserUrl).toBe('https://www.ncpamumbai.com/');
  });

  it.each([
    ['plain text', 'not a link'],
    ['an http link', 'http://example.com/tickets'],
    ['a script link', 'javascript:alert(1)'],
  ])('rejects %s, so tickets only ever link to secure pages', async (_label, organiserUrl) => {
    const res = await request(app).post('/api/events').set(auth(adminToken)).send(newEvent({ organiserUrl }));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('can be changed and removed later', async () => {
    const event = await createEvent();
    const set = await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(adminToken))
      .send({ organiserUrl: 'https://example.com/tickets' });
    const cleared = await request(app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ organiserUrl: null });

    expect(set.body.organiserUrl).toBe('https://example.com/tickets');
    expect(cleared.status).toBe(200);
    expect(cleared.body.organiserUrl).toBeNull();
  });
});

describe('PUT /api/events/:id', () => {
  it('updates the details of an event', async () => {
    const event = await createEvent();
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(adminToken))
      .send({ name: 'Rock Night Encore', ticketPrice: 150000 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Rock Night Encore', ticketPrice: 150000, code: 'CNC-001' });
  });

  it('allows keeping the same code', async () => {
    const event = await createEvent();
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ code: 'CNC-001' });
    expect(res.status).toBe(200);
  });

  it("rejects another event's code", async () => {
    await createEvent({ code: 'TAKEN' });
    const event = await createEvent();
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ code: 'taken' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('does not let seats be changed here (use add seats)', async () => {
    const event = await createEvent();
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(adminToken)).send({ seatsAvailable: 5 });
    expect(res.status).toBe(400);
  });

  it('rejects moving an event into the past', async () => {
    const event = await createEvent();
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(adminToken))
      .send({ startsAt: '2027-01-01T00:00:00.000Z' });
    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown event and 403 for a non-admin', async () => {
    const event = await createEvent();
    const unknown = await request(app)
      .put('/api/events/00000000-0000-0000-0000-000000000000')
      .set(auth(adminToken))
      .send({ name: 'x' });
    const notUuid = await request(app).put('/api/events/abc').set(auth(adminToken)).send({ name: 'x' });
    const asUser = await request(app).put(`/api/events/${event.id}`).set(auth(userToken)).send({ name: 'x' });

    expect(unknown.status).toBe(404);
    expect(notUuid.status).toBe(404);
    expect(asUser.status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('deletes an event without bookings', async () => {
    const event = await createEvent();
    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(adminToken));
    const list = await request(app).get('/api/events').set(auth(userToken));

    expect(res.status).toBe(204);
    expect(list.body).toEqual([]);
  });

  it('refuses to delete an event that has bookings, so booking records are kept', async () => {
    const event = await createEvent();
    const user = await createUser();
    await pool.query('INSERT INTO bookings (user_id, event_id, tickets, total_price) VALUES ($1, $2, 1, 120000)', [
      user.id,
      event.id,
    ]);

    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(adminToken));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
  });

  it('returns 404 for an unknown event and 403 for a non-admin', async () => {
    const event = await createEvent();
    expect((await request(app).delete('/api/events/00000000-0000-0000-0000-000000000000').set(auth(adminToken))).status).toBe(404);
    expect((await request(app).delete(`/api/events/${event.id}`).set(auth(userToken))).status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats to an event', async () => {
    const event = await createEvent({ seatsAvailable: 0 });
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(adminToken)).send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(50);
  });

  it.each([0, -3, 2.5, '10'])('rejects %s seats and leaves the count unchanged', async (seats) => {
    const event = await createEvent({ seatsAvailable: 10 });
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(adminToken)).send({ seats });
    const list = await request(app).get('/api/events').set(auth(userToken));

    expect(res.status).toBe(400);
    expect(list.body[0].seatsAvailable).toBe(10);
  });

  it('is admin only and returns 404 for an unknown event', async () => {
    const event = await createEvent();
    expect((await request(app).post(`/api/events/${event.id}/add-seats`).set(auth(userToken)).send({ seats: 5 })).status).toBe(403);
    expect(
      (await request(app).post('/api/events/00000000-0000-0000-0000-000000000000/add-seats').set(auth(adminToken)).send({ seats: 5 })).status,
    ).toBe(404);
  });
});
