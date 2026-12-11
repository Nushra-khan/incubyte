import type { z } from 'zod';
import { Errors } from '../domain/errors.js';

/** Converts Zod issues into a short list of { field, message } for the client. */
export function toFieldErrors(error: z.ZodError) {
  return error.issues.map((issue) => ({
    field: issue.path.join('.') || '(body)',
    message: issue.message,
  }));
}

/** Parses `input` with `schema` or throws a 400 VALIDATION_ERROR listing every invalid field. */
export function parse<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) throw Errors.validation(toFieldErrors(result.error));
  return result.data;
}
