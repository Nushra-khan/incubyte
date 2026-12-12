import type { Clock } from './clock.js';

interface Attempts {
  failures: number;
  firstFailureAt: number;
  blockedUntil: number;
}

/**
 * Slows down password guessing: after `maxFailures` wrong passwords for one email within
 * `windowMs`, that email is blocked for `windowMs`. A successful login clears the count.
 *
 * Kept in memory, which suits a single API instance. Running several instances would need a
 * shared store such as Redis or a database table.
 */
export class LoginThrottle {
  private readonly attempts = new Map<string, Attempts>();

  constructor(
    private readonly clock: Clock,
    private readonly maxFailures = 5,
    readonly windowMs = 15 * 60 * 1000,
  ) {}

  /** Seconds until this email may try again, or 0 if it is not blocked. */
  retryAfterSeconds(email: string): number {
    const entry = this.attempts.get(email);
    if (!entry) return 0;
    const now = this.clock.now().getTime();
    if (entry.blockedUntil > now) return Math.ceil((entry.blockedUntil - now) / 1000);
    if (entry.blockedUntil || now - entry.firstFailureAt > this.windowMs) this.attempts.delete(email);
    return 0;
  }

  recordFailure(email: string): void {
    const now = this.clock.now().getTime();
    const entry = this.attempts.get(email);
    const current = entry && now - entry.firstFailureAt <= this.windowMs ? entry : { failures: 0, firstFailureAt: now, blockedUntil: 0 };
    current.failures += 1;
    if (current.failures >= this.maxFailures) current.blockedUntil = now + this.windowMs;
    this.attempts.set(email, current);
  }

  reset(email: string): void {
    this.attempts.delete(email);
  }
}
