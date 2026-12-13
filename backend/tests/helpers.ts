import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app.js';
import { pool } from '../src/db/pool.js';
import { runMigrations } from '../src/db/migrator.js';
import { hashPassword } from '../src/lib/password.js';
import { signToken } from '../src/lib/jwt.js';
import { UserRepository } from '../src/repositories/userRepository.js';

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
  await pool.query('TRUNCATE notifications, bookings, events, users RESTART IDENTITY CASCADE');
}

export function buildApp(clock = new TestClock()): { app: Express; clock: TestClock } {
  return { app: createApp({ clock }), clock };
}

/** Inserts a user through the repository (as sign-up does) and returns it with a valid token. */
export async function createUser(
  overrides: { name?: string; email?: string; role?: 'USER' | 'ADMIN' } = {},
): Promise<{ id: string; email: string; role: 'USER' | 'ADMIN'; token: string }> {
  const email = overrides.email ?? `user${Math.random().toString(36).slice(2, 8)}@example.com`;
  const role = overrides.role ?? 'USER';
  const user = await new UserRepository(pool).create({
    name: overrides.name ?? 'Test User',
    email,
    passwordHash: await hashPassword('password123'),
    role,
  });
  if (!user) throw new Error(`Test user ${email} already exists`);
  const id = user.id;
  return { id, email, role, token: signToken({ sub: id, role }) };
}

export const createAdmin = () => createUser({ role: 'ADMIN', name: 'Admin' });

export function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

export { request };
