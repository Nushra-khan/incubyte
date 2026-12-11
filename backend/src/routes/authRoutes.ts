import { Router } from 'express';
import { parse } from '../middleware/validate.js';
import { loginSchema, registerSchema } from '../schemas/auth.js';
import type { AuthService } from '../services/authService.js';

export function authRoutes(auth: AuthService): Router {
  const router = Router();

  router.post('/register', async (req, res) => {
    const result = await auth.register(parse(registerSchema, req.body));
    res.status(201).json(result);
  });

  router.post('/login', async (req, res) => {
    const result = await auth.login(parse(loginSchema, req.body));
    res.json(result);
  });

  return router;
}
