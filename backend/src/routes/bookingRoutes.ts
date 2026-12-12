import { Router } from 'express';
import { authenticate, currentUser, requireRole } from '../middleware/auth.js';
import type { BookingService } from '../services/bookingService.js';
import { parseId } from './params.js';

/** POST /api/events/:id/book and GET /api/events/:id/bookings — mounted under /api/events. */
export function eventBookingRoutes(bookings: BookingService): Router {
  const router = Router();

  // Admins can see who booked an event, with each person's photo.
  router.get('/:id/bookings', authenticate, requireRole('ADMIN'), async (req, res) => {
    res.json(await bookings.listForEvent(parseId(req.params.id, 'Event')));
  });

  router.post('/:id/book', authenticate, async (req, res) => {
    const eventId = parseId(req.params.id, 'Event');
    const booking = await bookings.book(currentUser(req).id, eventId, req.body?.tickets);
    res.status(201).json(booking);
  });

  return router;
}

/** /api/bookings/... */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', async (req, res) => {
    res.json(await bookings.listForUser(currentUser(req).id));
  });

  router.post('/:id/cancel', async (req, res) => {
    const bookingId = parseId(req.params.id, 'Booking');
    res.json(await bookings.cancel(currentUser(req).id, bookingId));
  });

  return router;
}
