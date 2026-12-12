import { beforeEach, describe, expect, it } from 'vitest';
import { auth, buildApp, createUser, request, resetDatabase } from '../helpers.js';

const { app, clock } = buildApp();
let riya: { id: string; email: string; token: string };

// createUser gives every test user the password "password123".
beforeEach(async () => {
  clock.set(new Date('2027-01-10T12:00:00Z'));
  await resetDatabase();
  riya = await createUser({ name: 'Riya', email: `riya${Math.random().toString(36).slice(2, 8)}@example.com` });
});

const login = (email: string, password: string) => request(app).post('/api/auth/login').send({ email, password });

describe('login rate limiting', () => {
  it('blocks an email for 15 minutes after 5 wrong passwords, even with the right one', async () => {
    for (let i = 0; i < 5; i++) expect((await login(riya.email, 'wrong-password')).status).toBe(401);

    const blocked = await login(riya.email, 'password123');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_ATTEMPTS');
    expect(blocked.body.error.message).toContain('15 minutes');
    expect(blocked.headers['retry-after']).toBe('900');
  });

  it('lets the person log in again once the 15 minutes have passed', async () => {
    for (let i = 0; i < 5; i++) await login(riya.email, 'wrong-password');

    clock.set(new Date('2027-01-10T12:15:01Z'));
    expect((await login(riya.email, 'password123')).status).toBe(200);
  });

  it('forgets earlier mistakes after a successful login', async () => {
    for (let i = 0; i < 4; i++) await login(riya.email, 'wrong-password');
    expect((await login(riya.email, 'password123')).status).toBe(200);

    for (let i = 0; i < 4; i++) await login(riya.email, 'wrong-password');
    expect((await login(riya.email, 'password123')).status).toBe(200);
  });

  it('counts each email separately, ignoring case', async () => {
    const arjun = await createUser({ email: 'arjun-limit@example.com' });
    for (let i = 0; i < 5; i++) await login(riya.email.toUpperCase(), 'wrong-password');

    expect((await login(riya.email, 'password123')).status).toBe(429);
    expect((await login(arjun.email, 'password123')).status).toBe(200);
  });
});

describe('POST /api/users/me/password', () => {
  const change = (token: string, body: object) =>
    request(app).post('/api/users/me/password').set(auth(token)).send(body);

  it('changes my password, so only the new one works', async () => {
    const res = await change(riya.token, { currentPassword: 'password123', newPassword: 'brand-new-pass' });

    expect(res.status).toBe(204);
    expect((await login(riya.email, 'password123')).status).toBe(401);
    expect((await login(riya.email, 'brand-new-pass')).status).toBe(200);
  });

  it('rejects a wrong current password', async () => {
    const res = await change(riya.token, { currentPassword: 'not-it', newPassword: 'brand-new-pass' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('WRONG_PASSWORD');
  });

  it.each([
    ['a short new password', { currentPassword: 'password123', newPassword: 'short' }],
    ['the same password again', { currentPassword: 'password123', newPassword: 'password123' }],
    ['a missing current password', { newPassword: 'brand-new-pass' }],
  ])('rejects %s', async (_label, body) => {
    const res = await change(riya.token, body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires a logged-in user', async () => {
    const res = await request(app).post('/api/users/me/password').send({ currentPassword: 'a', newPassword: 'b' });
    expect(res.status).toBe(401);
  });
});
