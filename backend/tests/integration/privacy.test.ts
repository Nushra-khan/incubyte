import { beforeEach, describe, expect, it } from 'vitest';
import { auth, buildApp, createAdmin, createUser, request, resetDatabase } from '../helpers.js';

const { app, clock } = buildApp();
const START = new Date('2027-01-10T12:00:00Z');
let adminToken: string;
let riya: { id: string; email: string; token: string };

async function createEvent(startsAt: string, seatsAvailable = 10) {
  const res = await request(app)
    .post('/api/events')
    .set(auth(adminToken))
    .send({
      code: `EV-${Math.random().toString(36).slice(2, 7)}`,
      name: 'Rock Night Live',
      venue: 'Phoenix Arena',
      category: 'CONCERT',
      startsAt,
      ticketPrice: 120000,
      seatsAvailable,
    });
  expect(res.status).toBe(201);
  return res.body as { id: string };
}

const book = (eventId: string, token: string, tickets: number) =>
  request(app).post(`/api/events/${eventId}/book`).set(auth(token)).send({ tickets });

const seatsOf = async (eventId: string) =>
  (await request(app).get(`/api/events/${eventId}`).set(auth(adminToken))).body.seatsAvailable as number;

const deleteAccount = (token: string, body: object) => request(app).delete('/api/users/me').set(auth(token)).send(body);

beforeEach(async () => {
  clock.set(START);
  await resetDatabase();
  adminToken = (await createAdmin()).token;
  riya = await createUser({ name: 'Riya Sharma', email: 'riya@example.com' });
});

describe('Accepting the terms at sign-up', () => {
  it('records when the terms were accepted', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Arjun', email: 'arjun@example.com', password: 'secret-pass-1', acceptTerms: true });

    expect(res.status).toBe(201);
    const me = await request(app).get('/api/users/me').set(auth(res.body.token));
    expect(me.body.termsAcceptedAt).toEqual(expect.any(String));
  });
});

describe('GET /api/users/me/export', () => {
  it('downloads my profile and bookings as JSON, without the password hash', async () => {
    const event = await createEvent('2027-02-14T14:00:00.000Z');
    await book(event.id, riya.token, 2);

    const res = await request(app).get('/api/users/me/export').set(auth(riya.token));

    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toMatch(/attachment; filename="?departures-my-data\.json"?/);
    expect(res.body.exportedAt).toBe(START.toISOString());
    expect(res.body.profile).toMatchObject({ name: 'Riya Sharma', email: 'riya@example.com' });
    expect(res.body.profile).not.toHaveProperty('passwordHash');
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0]).toMatchObject({ tickets: 2, event: { name: 'Rock Night Live' } });
  });

  it('requires a logged-in user', async () => {
    expect((await request(app).get('/api/users/me/export')).status).toBe(401);
  });
});

describe('DELETE /api/users/me', () => {
  it('needs my current password', async () => {
    const wrong = await deleteAccount(riya.token, { password: 'not-my-password' });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe('WRONG_PASSWORD');

    const missing = await deleteAccount(riya.token, {});
    expect(missing.status).toBe(400);
    expect(missing.body.error.code).toBe('VALIDATION_ERROR');

    expect((await request(app).get('/api/users/me').set(auth(riya.token))).status).toBe(200);
  });

  it('removes my personal details, so I can no longer log in', async () => {
    await request(app)
      .patch('/api/users/me')
      .set(auth(riya.token))
      .send({ prefix: 'Dr', socialHandle: '@riya', address: '12 Marine Drive' });

    const res = await deleteAccount(riya.token, { password: 'password123' });
    expect(res.status).toBe(204);

    const login = await request(app).post('/api/auth/login').send({ email: 'riya@example.com', password: 'password123' });
    expect(login.status).toBe(401);
  });

  it('stops my old token from working straight away', async () => {
    await deleteAccount(riya.token, { password: 'password123' });

    expect((await request(app).get('/api/users/me').set(auth(riya.token))).status).toBe(401);
    expect((await request(app).get('/api/bookings/me').set(auth(riya.token))).status).toBe(401);
    expect((await request(app).get('/api/events').set(auth(riya.token))).status).toBe(401);
  });

  it('cancels my upcoming bookings and returns their seats', async () => {
    const event = await createEvent('2027-02-14T14:00:00.000Z', 10);
    await book(event.id, riya.token, 3);
    expect(await seatsOf(event.id)).toBe(7);

    await deleteAccount(riya.token, { password: 'password123' });

    expect(await seatsOf(event.id)).toBe(10);
  });

  it('keeps past bookings, anonymised, because every booking must be stored', async () => {
    const event = await createEvent('2027-01-11T10:00:00.000Z', 10);
    await book(event.id, riya.token, 2);
    clock.set(new Date('2027-01-12T10:00:00Z')); // the event is over

    await deleteAccount(riya.token, { password: 'password123' });

    const attendees = await request(app).get(`/api/events/${event.id}/bookings`).set(auth(adminToken));
    expect(attendees.body).toHaveLength(1);
    expect(attendees.body[0]).toMatchObject({ status: 'CONFIRMED', tickets: 2, user: { name: 'Deleted user', avatar: null } });
    expect(attendees.body[0].user.email).not.toContain('riya');
    expect(await seatsOf(event.id)).toBe(8);
  });

  it('lets the same email sign up again afterwards', async () => {
    await deleteAccount(riya.token, { password: 'password123' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Riya', email: 'riya@example.com', password: 'secret-pass-1', acceptTerms: true });
    expect(res.status).toBe(201);
  });

  it('refuses to delete an admin account from the profile', async () => {
    const admin = await createAdmin();
    const res = await deleteAccount(admin.token, { password: 'password123' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});
