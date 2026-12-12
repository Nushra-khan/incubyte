import { Router } from 'express';
import { authenticate, currentUser } from '../middleware/auth.js';
import { parse } from '../middleware/validate.js';
import { updateProfileSchema } from '../schemas/profile.js';
import type { ProfileService } from '../services/profileService.js';

/** /api/users/me: the logged-in user's own profile. */
export function profileRoutes(profiles: ProfileService): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', async (req, res) => {
    res.json(await profiles.get(currentUser(req).id));
  });

  router.patch('/me', async (req, res) => {
    res.json(await profiles.update(currentUser(req).id, parse(updateProfileSchema, req.body)));
  });

  return router;
}
