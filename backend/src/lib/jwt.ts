import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env.js';

export type Role = 'USER' | 'ADMIN';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export function signToken(payload: TokenPayload): string {
  return jwt.sign({ role: payload.role }, env.jwtSecret, {
    subject: payload.sub,
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

/** Returns the payload of a valid token, or null if it is missing, expired or tampered with. */
export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    if (typeof decoded === 'string' || !decoded.sub) return null;
    if (decoded.role !== 'USER' && decoded.role !== 'ADMIN') return null;
    return { sub: decoded.sub, role: decoded.role };
  } catch {
    return null;
  }
}
