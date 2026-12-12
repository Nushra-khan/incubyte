import { Router } from 'express';
import { authenticate, currentUser } from '../middleware/auth.js';
import { parse } from '../middleware/validate.js';
import { changePasswordSchema, deleteAccountSchema } from '../schemas/auth.js';
import { updateProfileSchema } from '../schemas/profile.js';
import type { AccountService } from '../services/accountService.js';
import type { AuthService } from '../services/authService.js';
import type { ProfileService } from '../services/profileService.js';

/** /api/users/me: the logged-in user's own profile, password and data. */
export function profileRoutes(profiles: ProfileService, auth: AuthService, accounts: AccountService): Router {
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

  router.get('/me/export', async (req, res) => {
    res.attachment('departures-my-data.json').json(await accounts.export(currentUser(req).id));
  });

  router.delete('/me', async (req, res) => {
    await accounts.delete(currentUser(req).id, parse(deleteAccountSchema, req.body));
    res.status(204).end();
  });

  return router;
}
