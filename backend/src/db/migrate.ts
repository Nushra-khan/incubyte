import { pool } from './pool.js';
import { runMigrations } from './migrator.js';

const applied = await runMigrations(pool);
console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Database is up to date.');
await pool.end();
