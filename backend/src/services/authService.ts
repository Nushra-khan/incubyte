import { Errors } from '../domain/errors.js';
import { signToken } from '../lib/jwt.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import type { User, UserRepository } from '../repositories/userRepository.js';
import type { LoginInput, RegisterInput } from '../schemas/auth.js';

export interface AuthResult {
  user: User;
  token: string;
}

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  /** Registers a new USER. The role is never taken from the request. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const user = await this.users.create({
      name: input.name,
      email: input.email,
      passwordHash: await hashPassword(input.password),
    });
    if (!user) throw Errors.emailTaken();
    return { user, token: signToken({ sub: user.id, role: user.role }) };
  }

  /** Same error for unknown email and wrong password, so accounts cannot be discovered. */
  async login(input: LoginInput): Promise<AuthResult> {
    const found = await this.users.findByEmail(input.email);
    if (!found || !(await verifyPassword(input.password, found.passwordHash))) {
      throw Errors.invalidCredentials();
    }
    const { passwordHash: _omit, ...user } = found;
    return { user, token: signToken({ sub: user.id, role: user.role }) };
  }
}
