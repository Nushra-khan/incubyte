import { Errors } from '../domain/errors.js';
import type { User, UserRepository } from '../repositories/userRepository.js';
import type { UpdateProfileInput } from '../schemas/profile.js';

/** Reading and editing your own profile: name and photo. Email and role never change here. */
export class ProfileService {
  constructor(private readonly users: UserRepository) {}

  async get(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw Errors.notFound('User');
    return user;
  }

  async update(userId: string, input: UpdateProfileInput): Promise<User> {
    const user = await this.users.updateProfile(userId, input);
    if (!user) throw Errors.notFound('User');
    return user;
  }
}
