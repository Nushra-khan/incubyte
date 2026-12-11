import { z } from 'zod';
import { Errors } from '../domain/errors.js';

const uuid = z.uuid();

/** Route ids are UUIDs; anything else cannot exist, so it is a 404 rather than a 400. */
export function parseId(value: unknown, what: string): string {
  const result = uuid.safeParse(value);
  if (!result.success) throw Errors.notFound(what);
  return result.data;
}
