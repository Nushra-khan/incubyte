import { beforeEach, describe, expect, it } from 'vitest';
import { auth, buildApp, createUser, request, resetDatabase } from '../helpers.js';

beforeEach(async () => {
  await resetDatabase();
});

describe('rate limit on the sign-up and log-in endpoints', () => {
  it('allows 50 requests per address in 15 minutes, then answers 429 with Retry-After', async () => {
    const { app } = buildApp();
    let n = 0;
    // A different email each time, so the per-email login throttle never kicks in first.
    const attempt = () => request(app).post('/api/auth/login').send({ email: `nobody${n++}@example.com`, password: 'whatever1' });

    for (let i = 0; i < 50; i++) expect((await attempt()).status).toBe(401);

    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('TOO_MANY_REQUESTS');
    expect(Number(blocked.headers['retry-after'])).toBeGreaterThan(0);

    const signUp = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Riya', email: 'riya@example.com', password: 'password123', acceptTerms: true });
    expect(signUp.status).toBe(429);
  });

  it('opens again once the 15 minutes have passed', async () => {
    const { app, clock } = buildApp();
    let n = 0;
    // A different email each time, so the per-email login throttle never kicks in first.
    const attempt = () => request(app).post('/api/auth/login').send({ email: `nobody${n++}@example.com`, password: 'whatever1' });
    for (let i = 0; i < 51; i++) await attempt();

    clock.set(new Date(clock.now().getTime() + 15 * 60 * 1000 + 1000));
    expect((await attempt()).status).toBe(401);
  });

  it('does not limit the rest of the API', async () => {
    const { app } = buildApp();
    const user = await createUser();
    for (let i = 0; i < 55; i++) await request(app).get('/api/events').set(auth(user.token));
    expect((await request(app).get('/api/events').set(auth(user.token))).status).toBe(200);
  });
});

describe('caching of API responses', () => {
  it('tells browsers and proxies not to store personal data', async () => {
    const { app } = buildApp();
    const user = await createUser();
    const response = await request(app).get('/api/bookings/me').set(auth(user.token));
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('does not reveal the server framework', async () => {
    const { app } = buildApp();
    const response = await request(app).get('/api/health');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});
