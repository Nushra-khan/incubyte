/**
 * An error the API reports to the client as-is.
 * `code` is a stable machine-readable identifier; `message` is a human-readable explanation.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    /** Extra response headers, such as Retry-After. */
    public readonly headers?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const Errors = {
  validation: (details: unknown) => new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid.', details),
  invalidTicketCount: () =>
    new AppError(400, 'INVALID_TICKET_COUNT', 'The number of tickets must be a whole number of at least 1.'),
  unauthenticated: () => new AppError(401, 'UNAUTHENTICATED', 'Log in to continue.'),
  invalidCredentials: () => new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.'),
  forbidden: (message = 'You do not have permission to do this.') => new AppError(403, 'FORBIDDEN', message),
  notFound: (what: string) => new AppError(404, 'NOT_FOUND', `${what} was not found.`),
  emailTaken: () => new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.'),
  eventCodeTaken: (code: string) =>
    new AppError(409, 'EVENT_CODE_TAKEN', `Another event already uses the code ${code}.`),
  insufficientSeats: (available: number) =>
    new AppError(
      409,
      'INSUFFICIENT_SEATS',
      available === 0
        ? 'This event is sold out.'
        : `Only ${available} ${available === 1 ? 'seat is' : 'seats are'} left. Choose ${available} or fewer.`,
    ),
  eventStarted: () => new AppError(409, 'EVENT_ALREADY_STARTED', 'This event has already started.'),
  eventCancelled: () => new AppError(409, 'EVENT_CANCELLED', 'This event has been cancelled.'),
  alreadyCancelled: () => new AppError(409, 'ALREADY_CANCELLED', 'This booking is already cancelled.'),
  tooManyAttempts: (retryAfterSeconds: number) =>
    new AppError(
      429,
      'TOO_MANY_ATTEMPTS',
      `Too many wrong passwords. Try again in ${Math.ceil(retryAfterSeconds / 60)} minutes.`,
      undefined,
      { 'Retry-After': String(retryAfterSeconds) },
    ),
  wrongPassword: () => new AppError(400, 'WRONG_PASSWORD', 'Your current password is incorrect.'),
  eventHasBookings: () =>
    new AppError(409, 'EVENT_HAS_BOOKINGS', 'This event has bookings, so it cannot be deleted.'),
};
