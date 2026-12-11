import type { NextFunction, Request, Response } from 'express';
import { Errors } from '../domain/errors.js';
import { verifyToken, type Role } from '../lib/jwt.js';

export interface AuthUser {
  id: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** Requires a valid `Authorization: Bearer <token>` header and attaches the user to the request. */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  const payload = scheme === 'Bearer' && token ? verifyToken(token) : null;
  if (!payload) return next(Errors.unauthenticated());
  req.user = { id: payload.sub, role: payload.role };
  next();
}

/** Must run after `authenticate`. Rejects users whose role is not in the allowed list. */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(Errors.forbidden());
    }
    next();
  };
}

/** Returns the authenticated user, for handlers that run behind `authenticate`. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw Errors.unauthenticated();
  return req.user;
}
