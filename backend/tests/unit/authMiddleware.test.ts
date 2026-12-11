import { describe, expect, it } from 'vitest';
import express from 'express';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { authenticate, requireRole } from '../../src/middleware/auth.js';
import { errorHandler } from '../../src/middleware/errorHandler.js';
import { signToken } from '../../src/lib/jwt.js';

function appWith(...handlers: express.RequestHandler[]) {
  const app = express();
  app.get('/protected', ...handlers, (req, res) => {
    res.json({ user: req.user });
  });
  app.use(errorHandler);
  return app;
}

describe('authenticate', () => {
  const app = appWith(authenticate);

  it('rejects a request without a token', async () => {
    const res = await request(app).get('/protected');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('rejects a tampered token', async () => {
    const token = jwt.sign({ sub: 'user-1', role: 'ADMIN' }, 'some-other-secret');
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const token = jwt.sign({ sub: 'user-1', role: 'USER' }, process.env.JWT_SECRET!, { expiresIn: -10 });
    const res = await request(app).get('/protected').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(401);
  });

  it('attaches the user from a valid token', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${signToken({ sub: 'user-1', role: 'USER' })}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: 'user-1', role: 'USER' });
  });
});

describe('requireRole', () => {
  const app = appWith(authenticate, requireRole('ADMIN'));

  it('rejects a user without the role', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${signToken({ sub: 'user-1', role: 'USER' })}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('lets an admin through', async () => {
    const res = await request(app)
      .get('/protected')
      .set('Authorization', `Bearer ${signToken({ sub: 'admin-1', role: 'ADMIN' })}`);
    expect(res.status).toBe(200);
  });
});
