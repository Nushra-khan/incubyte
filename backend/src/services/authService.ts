import { Errors } from '../domain/errors.js';
import { signToken } from '../lib/jwt.js';
import type { LoginThrottle } from '../lib/loginThrottle.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import type { User, UserRepository } from '../repositories/userRepository.js';
import type { ChangePasswordInput, LoginInput, RegisterInput } from '../schemas/auth.js';

export interface AuthResult {
  user: User;
  token: string;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly throttle: LoginThrottle,
  ) {}

  /** Registers a new USER. The role is never taken from the request. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      termsAccepted: input.acceptTerms,
    });
    if (!user) throw Errors.emailTaken();
    return { user, token: signToken({ sub: user.id, role: user.role }) };
  }

  /**
   * Same error for unknown email and wrong password, so accounts cannot be discovered.
   * After too many wrong passwords the email is blocked for a while, even for the right password.
   */
  async login(input: LoginInput): Promise<AuthResult> {
    const retryAfter = this.throttle.retryAfterSeconds(input.email);
    if (retryAfter > 0) throw Errors.tooManyAttempts(retryAfter);

    const found = await this.users.findByEmail(input.email);
    if (!found || !(await verifyPassword(input.password, found.passwordHash))) {
      this.throttle.recordFailure(input.email);
      throw Errors.invalidCredentials();
    }
    this.throttle.reset(input.email);
    const { passwordHash: _omit, ...user } = found;
    return { user, token: signToken({ sub: user.id, role: user.role }) };
  }

  /** Changes the password after checking the current one. */
  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const hash = await this.users.findPasswordHash(userId);
    if (!hash) throw Errors.notFound('User');
    if (!(await verifyPassword(input.currentPassword, hash))) throw Errors.wrongPassword();
    await this.users.updatePassword(userId, await hashPassword(input.newPassword));
  }
}
