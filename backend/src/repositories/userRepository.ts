import type { Queryable } from '../db/pool.js';
import type { Role } from '../lib/jwt.js';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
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
  created_at: Date;
  password_hash: string;
}

function toUser(row: UserRow): UserWithPassword {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    createdAt: row.created_at,
    passwordHash: row.password_hash,
  };
}

export class UserRepository {
  constructor(private readonly db: Queryable) {}

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const { rows } = await this.db.query<UserRow>('SELECT * FROM users WHERE email = $1', [email]);
    return rows[0] ? toUser(rows[0]) : null;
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
    if (!rows[0]) return null;
    const { passwordHash: _omit, ...user } = toUser(rows[0]);
    return user;
  }
}
