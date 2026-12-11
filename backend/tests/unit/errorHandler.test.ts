import { describe, expect, it, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import { errorHandler, notFoundHandler } from '../../src/middleware/errorHandler.js';
import { buildApp } from '../helpers.js';

describe('error handling', () => {
  const { app } = buildApp();

  it('reports malformed JSON as a 400', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('reports unknown endpoints as a 404 in the standard error shape', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('hides the details of unexpected errors', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = express();
    broken.get('/boom', () => {
      throw new Error('database password is hunter2');
    });
    broken.use(notFoundHandler);
    broken.use(errorHandler);

    const res = await request(broken).get('/boom');

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(res.body)).not.toContain('hunter2');
    consoleError.mockRestore();
  });

  it('answers the health check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ status: 'ok' });
  });
});
