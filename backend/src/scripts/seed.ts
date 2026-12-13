/**
 * Creates the admin account (from ADMIN_* environment variables), an optional demo
 * user account (from DEMO_USER_* variables, skipped if they are not set) and
 * sample events in the coming weeks (only the ones not added before).
 * Safe to run more than once.
 */
import { pool } from '../db/pool.js';
import { runMigrations } from '../db/migrator.js';
import { assertProductionSecrets } from '../config/secrets.js';
import { hashPassword } from '../lib/password.js';
import { EventRepository } from '../repositories/eventRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import type { CreateEventInput } from '../schemas/event.js';

const DAY = 24 * 60 * 60 * 1000;

/** A start time `days` from now at the given time in India (IST, UTC+5:30). */
function daysFromNow(days: number, istHour: number, istMinute = 0): Date {
  const date = new Date(Date.now() + days * DAY);
  date.setUTCHours(istHour, istMinute - 330, 0, 0);
  return date;
}

// Real venues with made-up shows, so the sample data looks believable without claiming real dates.
// Prices are in paise.
const sampleEvents: CreateEventInput[] = [
  // Concerts
  { code: 'CNC-ROCK', name: 'Rock Night Live', venue: 'Phoenix Arena, Mumbai', category: 'CONCERT', startsAt: daysFromNow(9, 19, 30), ticketPrice: 120000, seatsAvailable: 120 },
  { code: 'CNC-JAZZ', name: 'Monsoon Jazz Evening', venue: 'Blue Frog, Pune', category: 'CONCERT', startsAt: daysFromNow(30, 19, 30), ticketPrice: 150000, seatsAvailable: 80 },
  { code: 'CNC-SYMPHONY', name: 'Winter Symphony: Beethoven 9', venue: 'Jamshed Bhabha Theatre, NCPA, Mumbai', category: 'CONCERT', startsAt: daysFromNow(12, 19), ticketPrice: 180000, seatsAvailable: 640 },
  { code: 'CNC-SUFI', name: 'Sufi Nights at the Fort', venue: 'Purana Qila, New Delhi', category: 'CONCERT', startsAt: daysFromNow(19, 19, 30), ticketPrice: 99900, seatsAvailable: 1500 },
  { code: 'CNC-RETRO', name: 'Bollywood Retro Live', venue: 'Jawaharlal Nehru Stadium, New Delhi', category: 'CONCERT', startsAt: daysFromNow(34, 18), ticketPrice: 79900, seatsAvailable: 7 },
  // Conferences
  { code: 'CNF-DEVCON', name: 'DevCon India', venue: 'Bangalore International Exhibition Centre', category: 'CONFERENCE', startsAt: daysFromNow(16, 9, 30), ticketPrice: 450000, seatsAvailable: 4 },
  { code: 'CNF-DESIGN', name: 'Design Systems Summit', venue: 'Hyderabad International Convention Centre', category: 'CONFERENCE', startsAt: daysFromNow(40, 9, 30), ticketPrice: 300000, seatsAvailable: 200 },
  { code: 'CNF-AI', name: 'Applied AI Summit', venue: 'Jio World Convention Centre, Mumbai', category: 'CONFERENCE', startsAt: daysFromNow(21, 10), ticketPrice: 599900, seatsAvailable: 350 },
  { code: 'CNF-FINTECH', name: 'Fintech Forward 2027', venue: 'Bombay Exhibition Centre, Mumbai', category: 'CONFERENCE', startsAt: daysFromNow(45, 9), ticketPrice: 349900, seatsAvailable: 500 },
  { code: 'CNF-PRODUCT', name: 'Product Leaders Meetup', venue: 'KTPO Convention Centre, Bengaluru', category: 'CONFERENCE', startsAt: daysFromNow(7, 10), ticketPrice: 149900, seatsAvailable: 60 },
  // Sports
  { code: 'SPT-FINAL', name: 'Cricket League Final', venue: 'Wankhede Stadium, Mumbai', category: 'SPORTS', startsAt: daysFromNow(23, 19, 30), ticketPrice: 250000, seatsAvailable: 0 },
  { code: 'SPT-KABADDI', name: 'Kabaddi Derby: Mumbai vs Pune', venue: 'Dome, NSCI SVP Stadium, Mumbai', category: 'SPORTS', startsAt: daysFromNow(11, 20), ticketPrice: 59900, seatsAvailable: 900 },
  { code: 'SPT-DERBY', name: 'Kolkata Football Derby', venue: 'Salt Lake Stadium, Kolkata', category: 'SPORTS', startsAt: daysFromNow(27, 19), ticketPrice: 49900, seatsAvailable: 12000 },
  { code: 'SPT-10K', name: 'Bengaluru Midnight 10K', venue: 'Sree Kanteerava Stadium, Bengaluru', category: 'SPORTS', startsAt: daysFromNow(38, 23, 30), ticketPrice: 120000, seatsAvailable: 2 },
  // Theatre
  { code: 'THR-HAMLET', name: 'Hamlet', venue: 'Prithvi Theatre, Mumbai', category: 'THEATRE', startsAt: daysFromNow(5, 18, 30), ticketPrice: 80000, seatsAvailable: 60 },
  { code: 'THR-TUGHLAQ', name: 'Tughlaq', venue: 'Ranga Shankara, Bengaluru', category: 'THEATRE', startsAt: daysFromNow(14, 19, 30), ticketPrice: 50000, seatsAvailable: 45 },
  { code: 'THR-ANDHAYUG', name: 'Andha Yug', venue: 'Kamani Auditorium, New Delhi', category: 'THEATRE', startsAt: daysFromNow(25, 19), ticketPrice: 70000, seatsAvailable: 300 },
  { code: 'THR-ROMEO', name: 'Romeo and Juliet, in Hindustani', venue: 'Tata Theatre, NCPA, Mumbai', category: 'THEATRE', startsAt: daysFromNow(50, 19, 30), ticketPrice: 110000, seatsAvailable: 150 },
];

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} in backend/.env before seeding.`);
  return value;
}

assertProductionSecrets(process.env.NODE_ENV === 'production', {
  jwtSecret: requireEnv('JWT_SECRET'),
  adminPassword: requireEnv('ADMIN_PASSWORD'),
});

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

const demoEmail = process.env.DEMO_USER_EMAIL?.trim().toLowerCase();
const demoPassword = process.env.DEMO_USER_PASSWORD;
if (demoEmail && demoPassword) {
  const demo = await users.create({
    name: process.env.DEMO_USER_NAME ?? 'Demo User',
    email: demoEmail,
    passwordHash: await hashPassword(demoPassword),
    role: 'USER',
  });
  console.log(demo ? `Created user ${demoEmail}` : `User ${demoEmail} already exists`);
}

// Add any sample event whose code is not in the database yet, so re-running the seed tops
// up an older database without touching events that already exist.
const { rows } = await pool.query<{ code: string }>('SELECT code FROM events');
const existing = new Set(rows.map((row) => row.code));
const missing = sampleEvents.filter((event) => !existing.has(event.code));
const events = new EventRepository(pool);
for (const event of missing) await events.create(event);
console.log(missing.length ? `Added ${missing.length} sample events` : 'All sample events already exist');

// Give sample events a description for the details page, without overwriting one an admin wrote.
const descriptions: Record<string, string> = {
  'CNC-ROCK': 'Three local bands play the rock anthems of the 80s and 90s.\nDoors open at 6:30 pm. Standing only.',
  'CNC-JAZZ': 'An intimate evening of jazz standards with a quartet and guest vocalist.\nTables are shared. Food and drinks available.',
  'CNC-SYMPHONY': "A full orchestra and chorus perform Beethoven's Ninth Symphony.\nRunning time about 75 minutes, no interval.",
  'CNC-SUFI': 'Qawwali and Sufi music under the open sky inside the old fort walls.\nCarry a light shawl; it gets cool after sunset.',
  'CNC-RETRO': 'A live band and singers take you through Bollywood hits from the 70s to the 90s.\nAll ages welcome.',
  'CNF-DEVCON': 'Two tracks of talks on web, cloud and developer tools, plus hands-on workshops.\nLunch and coffee included.',
  'CNF-DESIGN': 'Case studies from teams building and scaling design systems.\nIncludes a panel and an evening meetup.',
  'CNF-AI': 'Practical talks on shipping AI features: evaluation, cost, safety and product design.\nBadge pickup from 9 am.',
  'CNF-FINTECH': 'Founders, banks and regulators on payments, lending and digital public infrastructure.\nFull-day pass.',
  'CNF-PRODUCT': 'An evening of lightning talks and open discussion for product managers.\nSnacks provided.',
  'SPT-FINAL': 'The season decider under lights. Gates open two hours before the first ball.\nNo outside food or bottles.',
  'SPT-KABADDI': 'A city derby on the mat with a packed indoor crowd.\nSeating is unreserved within your block.',
  'SPT-DERBY': 'One of the oldest football rivalries in Asia. Expect a loud, full stadium.\nArrive early for security checks.',
  'SPT-10K': 'A timed 10 km night run through the city centre. Bib collection the day before.\nEntry includes a medal and T-shirt.',
  'THR-HAMLET': "Shakespeare's tragedy in a tight, modern-dress staging.\nRunning time 2 hours 40 minutes with one interval.",
  'THR-TUGHLAQ': "Girish Karnad's play about the idealist sultan whose dreams turn to ruin.\nPerformed in English.",
  'THR-ANDHAYUG': "Dharamvir Bharati's verse drama set on the last day of the Mahabharata war.\nPerformed in Hindi.",
  'THR-ROMEO': 'The famous love story retold in Hindustani with live music.\nSuitable for ages 12 and up.',
};
for (const [code, text] of Object.entries(descriptions)) {
  await pool.query('UPDATE events SET description = $2 WHERE code = $1 AND description IS NULL', [code, text]);
}

await pool.end();
