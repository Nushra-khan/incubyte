/**
 * Creates the admin account (from ADMIN_* environment variables) and, if the
 * database has no events yet, a handful of sample events in the coming weeks.
 * Safe to run more than once.
 */
import { pool } from '../db/pool.js';
import { runMigrations } from '../db/migrator.js';
import { hashPassword } from '../lib/password.js';
import { EventRepository } from '../repositories/eventRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import type { CreateEventInput } from '../schemas/event.js';

const DAY = 24 * 60 * 60 * 1000;

function daysFromNow(days: number, hourUtc: number): Date {
  const date = new Date(Date.now() + days * DAY);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

const sampleEvents: CreateEventInput[] = [
  { code: 'CNC-ROCK', name: 'Rock Night Live', venue: 'Phoenix Arena, Mumbai', category: 'CONCERT', startsAt: daysFromNow(9, 14), ticketPrice: 120000, seatsAvailable: 120 },
  { code: 'CNF-DEVCON', name: 'DevCon India', venue: 'Bangalore International Exhibition Centre', category: 'CONFERENCE', startsAt: daysFromNow(16, 4), ticketPrice: 450000, seatsAvailable: 4 },
  { code: 'SPT-FINAL', name: 'Cricket League Final', venue: 'Wankhede Stadium, Mumbai', category: 'SPORTS', startsAt: daysFromNow(23, 14), ticketPrice: 250000, seatsAvailable: 0 },
  { code: 'THR-HAMLET', name: 'Hamlet', venue: 'Prithvi Theatre, Mumbai', category: 'THEATRE', startsAt: daysFromNow(5, 13), ticketPrice: 80000, seatsAvailable: 60 },
  { code: 'CNC-JAZZ', name: 'Monsoon Jazz Evening', venue: 'Blue Frog, Pune', category: 'CONCERT', startsAt: daysFromNow(30, 14), ticketPrice: 150000, seatsAvailable: 80 },
  { code: 'CNF-DESIGN', name: 'Design Systems Summit', venue: 'Hyderabad Convention Centre', category: 'CONFERENCE', startsAt: daysFromNow(40, 4), ticketPrice: 300000, seatsAvailable: 200 },
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in backend/.env before seeding.`);
  return value;
}

await runMigrations(pool);

const users = new UserRepository(pool);
const email = requireEnv('ADMIN_EMAIL').trim().toLowerCase();
const admin = await users.create({
  name: process.env.ADMIN_NAME ?? 'Admin',
  email,
  passwordHash: await hashPassword(requireEnv('ADMIN_PASSWORD')),
  role: 'ADMIN',
});
console.log(admin ? `Created admin ${email}` : `Admin ${email} already exists`);

const { rows } = await pool.query<{ count: string }>('SELECT count(*) FROM events');
if (Number(rows[0].count) === 0) {
  const events = new EventRepository(pool);
  for (const event of sampleEvents) await events.create(event);
  console.log(`Added ${sampleEvents.length} sample events`);
} else {
  console.log('Events already exist, sample events skipped');
}

await pool.end();
