import { createApp } from './app.js';
import { env } from './config/env.js';
import { assertProductionSecrets } from './config/secrets.js';
import { runMigrations } from './db/migrator.js';
import { pool } from './db/pool.js';

assertProductionSecrets(env.isProduction, { jwtSecret: env.jwtSecret });

// Apply any new database migrations before taking requests, so new code never meets an old schema.
const applied = await runMigrations(pool);
if (applied.length) console.log(`Applied migrations: ${applied.join(', ')}`);

createApp().listen(env.port, () => {
  console.log(`API listening on http://localhost:${env.port}`);
});
