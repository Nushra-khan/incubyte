import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { parse } from '../middleware/validate.js';
import { addSeatsSchema, createEventSchema, searchEventsSchema, updateEventSchema } from '../schemas/event.js';
import type { EventService } from '../services/eventService.js';
import { parseId } from './params.js';

export function eventRoutes(events: EventService): Router {
  const router = Router();
  const adminOnly = requireRole('ADMIN');

  // Every events endpoint is protected (the assignment lists them under "Events (Protected)").
  router.use(authenticate);

  router.get('/', async (_req, res) => {
    res.json(await events.listUpcoming());
  });

  // Declared before "/:id" routes so "search" is never read as an id.
  router.get('/search', async (req, res) => {
    res.json(await events.search(parse(searchEventsSchema, req.query)));
  });

  router.post('/', adminOnly, async (req, res) => {
    res.status(201).json(await events.create(parse(createEventSchema, req.body)));
  });

  router.get('/:id', async (req, res) => {
    res.json(await events.get(parseId(req.params.id, 'Event')));
  });

  router.put('/:id', adminOnly, async (req, res) => {
    const id = parseId(req.params.id, 'Event');
    const { seatsAvailable: _never, ...changes } = parse(updateEventSchema, req.body);
    res.json(await events.update(id, changes));
  });

  router.delete('/:id', adminOnly, async (req, res) => {
    await events.delete(parseId(req.params.id, 'Event'));
    res.status(204).end();
  });

  router.post('/:id/cancel', adminOnly, async (req, res) => {
    res.json(await events.cancel(parseId(req.params.id, 'Event')));
  });

  router.post('/:id/add-seats', adminOnly, async (req, res) => {
    const id = parseId(req.params.id, 'Event');
    const { seats } = parse(addSeatsSchema, req.body);
    res.json(await events.addSeats(id, seats));
  });

  return router;
}
