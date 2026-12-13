import { Errors } from '../domain/errors.js';
import type { Clock } from '../lib/clock.js';
import { verifyPassword } from '../lib/password.js';
import type { BookingRepository, BookingWithEvent } from '../repositories/bookingRepository.js';
import type { Notification, NotificationRepository } from '../repositories/notificationRepository.js';
import type { User, UserRepository } from '../repositories/userRepository.js';
import type { DeleteAccountInput } from '../schemas/auth.js';
import type { RunInTransaction } from './bookingService.js';

export interface DataExport {
  exportedAt: string;
  profile: User;
  bookings: BookingWithEvent[];
  notifications: Notification[];
}

/** Your rights over your own data: download a copy, or delete the account. */
export class AccountService {
  constructor(
    private readonly users: UserRepository,
    private readonly bookings: BookingRepository,
    private readonly notifications: NotificationRepository,
    private readonly clock: Clock,
    private readonly inTransaction: RunInTransaction,
  ) {}

  /** Everything stored about you, as one JSON document. The password hash is never included. */
  async export(userId: string): Promise<DataExport> {
    const profile = await this.users.findById(userId);
    if (!profile) throw Errors.notFound('User');
    return {
      exportedAt: this.clock.now().toISOString(),
      profile,
      bookings: await this.bookings.findByUser(userId),
      notifications: await this.notifications.listForUser(userId, Number.MAX_SAFE_INTEGER),
    };
  }

  /**
   * Deletes your account: upcoming bookings are cancelled and their seats returned, then every
   * personal detail is wiped. Past bookings stay, pointing at "Deleted user", because the
   * assignment requires every booking to be stored. Admin accounts are managed outside the app.
   */
  async delete(userId: string, input: DeleteAccountInput): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user) throw Errors.notFound('User');
    if (user.role === 'ADMIN') throw Errors.forbidden('Admin accounts cannot be deleted from the profile.');

    const hash = await this.users.findPasswordHash(userId);
    if (!hash || !(await verifyPassword(input.password, hash))) throw Errors.wrongPassword();

    const now = this.clock.now();
    await this.inTransaction(async (tx) => {
      await this.bookings.cancelUpcomingForUser(userId, now, tx);
      await this.notifications.deleteForUser(userId, tx);
      await this.users.anonymise(userId, now, tx);
    });
  }
}
