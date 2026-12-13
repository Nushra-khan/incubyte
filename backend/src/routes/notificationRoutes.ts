import { Router } from 'express';
import { authenticate, currentUser } from '../middleware/auth.js';
import type { NotificationService } from '../services/notificationService.js';
import { parseId } from './params.js';

/** /api/notifications: the bell. Each person only ever sees and changes their own. */
export function notificationRoutes(notifications: NotificationService): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res) => {
    res.json(await notifications.list(currentUser(req).id));
  });

  // Declared before "/:id/read" so "read-all" is never read as an id.
  router.post('/read-all', async (req, res) => {
    await notifications.markAllRead(currentUser(req).id);
    res.status(204).end();
  });

  router.post('/:id/read', async (req, res) => {
    await notifications.markRead(currentUser(req).id, parseId(req.params.id, 'Notification'));
    res.status(204).end();
  });

  return router;
}
