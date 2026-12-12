import { Router } from 'express';
import { authenticate, currentUser } from '../middleware/auth.js';
import { parse } from '../middleware/validate.js';
import { changePasswordSchema } from '../schemas/auth.js';
import { updateProfileSchema } from '../schemas/profile.js';
import type { AuthService } from '../services/authService.js';
import type { ProfileService } from '../services/profileService.js';

/** /api/users/me: the logged-in user's own profile and password. */
export function profileRoutes(profiles: ProfileService, auth: AuthService): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', async (req, res) => {
    res.json(await profiles.get(currentUser(req).id));
  });

  router.patch('/me', async (req, res) => {
    res.json(await profiles.update(currentUser(req).id, parse(updateProfileSchema, req.body)));
  });

  router.post('/me/password', async (req, res) => {
    await auth.changePassword(currentUser(req).id, parse(changePasswordSchema, req.body));
    res.status(204).end();
  });

  return router;
}
