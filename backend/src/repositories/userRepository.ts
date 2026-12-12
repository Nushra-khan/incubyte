import type { Queryable } from '../db/pool.js';
import type { Role } from '../lib/jwt.js';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** Profile photo as an image data URL, or null. */
  avatar: string | null;
  createdAt: Date;
}

export interface UserWithPassword extends User {
  passwordHash: string;
}

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string | null;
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
    const { rows } = await this.db.query<UserRow>('SELECT * FROM users WHERE email = $1', [email]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async findById(id: string): Promise<User | null> {
    const { rows } = await this.db.query<UserRow>('SELECT * FROM users WHERE id = $1', [id]);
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
  async create(input: { name: string; email: string; passwordHash: string; role?: Role }): Promise<User | null> {
    const { rows } = await this.db.query<UserRow>(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING
       RETURNING *`,
      [input.name, input.email, input.passwordHash, input.role ?? 'USER'],
    );
    return rows[0] ? withoutPassword(toUser(rows[0])) : null;
  }

  /** Changes only the fields given (name and/or photo). Returns null if the user no longer exists. */
  async updateProfile(id: string, changes: { name?: string; avatar?: string | null }): Promise<User | null> {
    const sets: string[] = [];
    const params: unknown[] = [id];
    if (changes.name !== undefined) {
      params.push(changes.name);
      sets.push(`name = $${params.length}`);
    }
    if (changes.avatar !== undefined) {
      params.push(changes.avatar);
      sets.push(`avatar = $${params.length}`);
    }
    const { rows } = await this.db.query<UserRow>(
      `UPDATE users SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
      params,
    );
    return rows[0] ? withoutPassword(toUser(rows[0])) : null;
  }
}
