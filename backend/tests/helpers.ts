import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrator.js';
import { hashPassword } from '../src/lib/password.js';
import { signToken } from '../src/lib/jwt.js';

/** A clock the tests can move forward to simulate time passing. */
export class TestClock {
  constructor(private current = new Date('2027-01-10T12:00:00Z')) {}
  now(): Date {
    return new Date(this.current);
  }
  set(date: Date): void {
    this.current = new Date(date);
  }
}

export async function resetDatabase(): Promise<void> {
  await runMigrations(pool);
  await pool.query('TRUNCATE bookings, events, users RESTART IDENTITY CASCADE');
}

export function buildApp(clock = new TestClock()): { app: Express; clock: TestClock } {
  return { app: createApp({ clock }), clock };
}

/** Inserts a user directly and returns it with a valid token. */
export async function createUser(
  overrides: { name?: string; email?: string; role?: 'USER' | 'ADMIN' } = {},
): Promise<{ id: string; email: string; role: 'USER' | 'ADMIN'; token: string }> {
  const email = overrides.email ?? `user${Math.random().toString(36).slice(2, 8)}@example.com`;
  const role = overrides.role ?? 'USER';
  const { rows } = await pool.query<{ id: string }>(
    'INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id',
    [overrides.name ?? 'Test User', email, await hashPassword('password123'), role],
  );
  const id = rows[0].id;
  return { id, email, role, token: signToken({ sub: id, role }) };
}

export const createAdmin = () => createUser({ role: 'ADMIN', name: 'Admin' });

export function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export { request };
