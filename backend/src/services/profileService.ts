import { Errors } from '../domain/errors.js';
import type { ProfileChanges, User, UserRepository } from '../repositories/userRepository.js';
import type { UpdateProfileInput } from '../schemas/profile.js';

const NAME_PARTS = ['prefix', 'firstName', 'lastName', 'suffix'] as const;
type NameParts = Pick<User, (typeof NAME_PARTS)[number]>;

/** "Dr Riya Kapoor PhD": the display name shown across the app, built from the name parts that are set. */
export function displayName(parts: NameParts): string {
  return NAME_PARTS.map((key) => parts[key])
    .filter(Boolean)
    .join(' ');
}

/** Reading and editing your own profile: contact details and photo. Email and role never change here. */
export class ProfileService {
  constructor(private readonly users: UserRepository) {}

  async get(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw Errors.notFound('User');
    return user;
  }

  async update(userId: string, input: UpdateProfileInput): Promise<User> {
    const current = await this.get(userId);
    const changes: ProfileChanges = { ...input };
    const sentParts = NAME_PARTS.filter((key) => input[key] !== undefined);
    if (sentParts.length > 0) {
      const next: NameParts = { ...current };
      for (const key of sentParts) next[key] = input[key] ?? null;
      changes.name = displayName(next);
    }
    const user = await this.users.updateProfile(userId, changes);
    if (!user) throw Errors.notFound('User');
    return user;
  }
}
