import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../domain/errors.js';

/**
 * Turns every error into the API's single error shape:
 * { "error": { "code", "message", "details"? } }.
 * Unexpected errors are logged and reported as a generic 500 so internals never leak.
 */
export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof AppError) {
    if (error.headers) res.set(error.headers);
    res.status(error.status).json({
      error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) },
    });
    return;
  }

  // Malformed JSON bodies come from express.json() as a SyntaxError with status 400.
  if (error instanceof SyntaxError && (error as { status?: number }).status === 400) {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' } });
    return;
  }

  console.error(error);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong. Try again later.' } });
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'This endpoint does not exist.' } });
}
