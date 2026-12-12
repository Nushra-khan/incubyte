import type { Queryable } from '../db/pool.js';
import type { Role } from '../lib/jwt.js';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Profile photo as an image data URL, or null. */
  avatar: string | null;
  prefix: string | null;
  firstName: string | null;
  lastName: string | null;
  suffix: string | null;
  socialHandle: string | null;
  address: string | null;
  /** When the Terms and Privacy Policy were accepted at sign-up, or null. */
  termsAcceptedAt: Date | null;
  createdAt: Date;
}

/** The profile columns that can be changed, by their API name. */
export type ProfileChanges = Partial<
  Pick<User, 'name' | 'avatar' | 'prefix' | 'firstName' | 'lastName' | 'suffix' | 'socialHandle' | 'address'>
>;

const PROFILE_COLUMNS: Record<keyof ProfileChanges, string> = {
  name: 'name',
  avatar: 'avatar',
  prefix: 'prefix',
  firstName: 'first_name',
  lastName: 'last_name',
  suffix: 'suffix',
  socialHandle: 'social_handle',
  address: 'address',
};

export interface UserWithPassword extends User {
  passwordHash: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string | null;
  prefix: string | null;
  first_name: string | null;
  last_name: string | null;
  suffix: string | null;
  social_handle: string | null;
  address: string | null;
  terms_accepted_at: Date | null;
  created_at: Date;
  password_hash: string;
}

function toUser(row: UserRow): UserWithPassword {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatar: row.avatar,
    prefix: row.prefix,
    firstName: row.first_name,
    lastName: row.last_name,
    suffix: row.suffix,
    socialHandle: row.social_handle,
    address: row.address,
    termsAcceptedAt: row.terms_accepted_at,
    createdAt: row.created_at,
    passwordHash: row.password_hash,
  };
}

function withoutPassword({ passwordHash: _omit, ...user }: UserWithPassword): User {
  return user;
}

export class UserRepository {
  constructor(private readonly db: Queryable) {}

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const { rows } = await this.db.query<UserRow>('SELECT * FROM users WHERE email = $1 AND deleted_at IS NULL', [email]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async findById(id: string): Promise<User | null> {
    const { rows } = await this.db.query<UserRow>('SELECT * FROM users WHERE id = $1 AND deleted_at IS NULL', [id]);
    return rows[0] ? withoutPassword(toUser(rows[0])) : null;
  }

  async findPasswordHash(id: string): Promise<string | null> {
    const { rows } = await this.db.query<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [id]);
    return rows[0]?.password_hash ?? null;
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, passwordHash]);
  }

  /** Inserts a user. Returns null if the email is already taken (unique constraint). */
  /** The name given at sign-up is also split into first name (first word) and last name (the rest). */
  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role?: Role;
    termsAccepted?: boolean;
  }): Promise<User | null> {
    const [firstName = input.name, ...rest] = input.name.trim().split(/\s+/);
    const { rows } = await this.db.query<UserRow>(
      `INSERT INTO users (name, email, password_hash, role, first_name, last_name, terms_accepted_at)
       VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $7::boolean THEN now() END)
       ON CONFLICT (email) DO NOTHING
       RETURNING *`,
      [input.name, input.email, input.passwordHash, input.role ?? 'USER', firstName.slice(0, 60), rest.join(' ').slice(0, 60) || null, input.termsAccepted ?? false],
    );
    return rows[0] ? withoutPassword(toUser(rows[0])) : null;
  }

  /** Changes only the fields given. Returns null if the user no longer exists. */
  async updateProfile(id: string, changes: ProfileChanges): Promise<User | null> {
    const sets: string[] = [];
    const params: unknown[] = [id];
    for (const [key, column] of Object.entries(PROFILE_COLUMNS) as [keyof ProfileChanges, string][]) {
      if (changes[key] === undefined) continue;
      params.push(changes[key]);
      sets.push(`${column} = $${params.length}`);
    }
    const { rows } = await this.db.query<UserRow>(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
      params,
    );
    return rows[0] ? withoutPassword(toUser(rows[0])) : null;
  }

  /** True while the account exists and hasn't been deleted. Checked on every logged-in request. */
  async isActive(id: string): Promise<boolean> {
    const { rows } = await this.db.query('SELECT 1 FROM users WHERE id = $1 AND deleted_at IS NULL', [id]);
    return rows.length > 0;
  }

  /**
   * Wipes every personal detail but keeps the row, so past bookings still point at it.
   * The email becomes a unique placeholder (freeing the real one) and the password can never match.
   */
  async anonymise(id: string, deletedAt: Date, db: Queryable = this.db): Promise<void> {
    await db.query(
      `UPDATE users
       SET name = 'Deleted user', email = 'deleted-' || id || '@deleted.invalid', password_hash = '!',
           avatar = NULL, prefix = NULL, first_name = NULL, last_name = NULL, suffix = NULL,
           social_handle = NULL, address = NULL, deleted_at = $2
       WHERE id = $1`,
      [id, deletedAt],
    );
  }
}
