import pg from 'pg';
import { env } from '../config/env.js';

/** Anything we can run a query on: the shared pool or a client inside a transaction. */
export type Queryable = Pick<pg.Pool, 'query'> | pg.PoolClient;

export const pool = new pg.Pool({ connectionString: env.databaseUrl });

/**
 * Runs `work` inside a single database transaction.
 * Commits when it resolves and rolls back when it throws, so callers never
 * leave seats or bookings half-updated.
 */
export async function withTransaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
