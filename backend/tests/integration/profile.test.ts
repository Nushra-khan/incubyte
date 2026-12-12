import { beforeEach, describe, expect, it } from 'vitest';
import { auth, buildApp, createAdmin, createUser, request, resetDatabase } from '../helpers.js';

const { app, clock } = buildApp();
let adminToken: string;
let riya: { id: string; email: string; token: string };

// A 1×1 PNG, the smallest real image to use as a profile photo.
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

beforeEach(async () => {
  clock.set(new Date('2027-01-10T12:00:00Z'));
  await resetDatabase();
  adminToken = (await createAdmin()).token;
  riya = await createUser({ name: 'Riya Sharma', email: 'riya@example.com' });
});

const me = (token: string) => request(app).get('/api/users/me').set(auth(token));
const update = (token: string, body: object) => request(app).patch('/api/users/me').set(auth(token)).send(body);

describe('GET /api/users/me', () => {
  it('returns my profile without the password hash', async () => {
    const res = await me(riya.token);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: riya.id, name: 'Riya Sharma', email: 'riya@example.com', role: 'USER', avatar: null });
    // The name given at sign-up is split into first and last name; the other contact details start empty.
    expect(res.body).toMatchObject({
      firstName: 'Riya',
      lastName: 'Sharma',
      prefix: null,
      suffix: null,
      socialHandle: null,
      address: null,
    });
    expect(res.body.createdAt).toEqual(expect.any(String));
    expect(res.body).not.toHaveProperty('passwordHash');
  });

  it('requires a logged-in user', async () => {
    const res = await request(app).get('/api/users/me');
    expect(res.status).toBe(401);
  });
});

describe('PATCH /api/users/me', () => {
  it('changes my contact details and builds my display name from them', async () => {
    const res = await update(riya.token, {
      prefix: 'Dr',
      firstName: 'Riya',
      lastName: 'Kapoor',
      suffix: 'PhD',
      socialHandle: '@riya.travels',
      address: '12 Marine Drive\nMumbai 400002',
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      name: 'Dr Riya Kapoor PhD',
      prefix: 'Dr',
      firstName: 'Riya',
      lastName: 'Kapoor',
      suffix: 'PhD',
      socialHandle: '@riya.travels',
      address: '12 Marine Drive\nMumbai 400002',
    });
    expect((await me(riya.token)).body).toMatchObject({ name: 'Dr Riya Kapoor PhD', socialHandle: '@riya.travels' });
  });

  it('clears optional details sent as empty text', async () => {
    await update(riya.token, { prefix: 'Ms', socialHandle: '@riya' });
    const res = await update(riya.token, { prefix: '', lastName: '  ', socialHandle: '' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Riya', prefix: null, lastName: null, socialHandle: null });
  });

  it('changes my profile photo', async () => {
    const res = await update(riya.token, { avatar: PHOTO });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Riya Sharma', avatar: PHOTO });
  });

  it('removes my profile photo', async () => {
    await update(riya.token, { avatar: PHOTO });
    const res = await update(riya.token, { avatar: null });
    expect(res.body.avatar).toBeNull();
  });

  it('never changes my role or email', async () => {
    const res = await update(riya.token, { firstName: 'Riya', role: 'ADMIN', email: 'new@example.com', name: 'Hacker' });
    expect(res.body).toMatchObject({ role: 'USER', email: 'riya@example.com', name: 'Riya Sharma' });
  });

  it.each([
    ['a web link', { avatar: 'https://example.com/me.png' }],
    ['a non-image data link', { avatar: 'data:text/html;base64,PHNjcmlwdD4=' }],
    ['a photo that is too large', { avatar: `data:image/png;base64,${'A'.repeat(80_000)}` }],
    ['an empty first name', { firstName: '  ' }],
    ['a first name that is too long', { firstName: 'R'.repeat(61) }],
    ['a prefix that is too long', { prefix: 'P'.repeat(21) }],
    ['a social handle with spaces', { socialHandle: 'riya travels' }],
    ['an address that is too long', { address: 'A'.repeat(301) }],
    ['nothing to change', {}],
  ])('rejects %s', async (_label, body) => {
    const res = await update(riya.token, body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('includes the photo when I log in', async () => {
    await update(riya.token, { avatar: PHOTO });
    const login = await request(app).post('/api/auth/login').send({ email: 'riya@example.com', password: 'password123' });
    expect(login.body.user.avatar).toBe(PHOTO);
  });
});

describe('GET /api/events/:id/bookings', () => {
  async function eventWithBookings() {
    const event = await request(app)
      .post('/api/events')
      .set(auth(adminToken))
      .send({
        code: 'CNC-ROCK',
        name: 'Rock Night Live',
        venue: 'Phoenix Arena',
        category: 'CONCERT',
        startsAt: '2027-02-14T14:00:00.000Z',
        ticketPrice: 120000,
        seatsAvailable: 10,
      });
    const arjun = await createUser({ name: 'Arjun Mehta', email: 'arjun@example.com' });
    await update(riya.token, { avatar: PHOTO });
    await request(app).post(`/api/events/${event.body.id}/book`).set(auth(riya.token)).send({ tickets: 2 });
    clock.set(new Date('2027-01-10T13:00:00Z'));
    await request(app).post(`/api/events/${event.body.id}/book`).set(auth(arjun.token)).send({ tickets: 1 });
    return event.body.id as string;
  }

  it('shows the admin who booked, with their photo, newest first', async () => {
    const eventId = await eventWithBookings();
    const res = await request(app).get(`/api/events/${eventId}/bookings`).set(auth(adminToken));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toMatchObject({
      tickets: 1,
      status: 'CONFIRMED',
      user: { name: 'Arjun Mehta', email: 'arjun@example.com', avatar: null },
    });
    expect(res.body[1]).toMatchObject({ tickets: 2, totalPrice: 240000, user: { name: 'Riya Sharma', avatar: PHOTO } });
    expect(res.body[1].user).not.toHaveProperty('passwordHash');
  });

  it('is admin only', async () => {
    const eventId = await eventWithBookings();
    const res = await request(app).get(`/api/events/${eventId}/bookings`).set(auth(riya.token));
    expect(res.status).toBe(403);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .get('/api/events/00000000-0000-4000-8000-000000000000/bookings')
      .set(auth(adminToken));
    expect(res.status).toBe(404);
  });
});
