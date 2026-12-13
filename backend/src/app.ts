import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { pool, withTransaction } from './db/pool.js';
import { systemClock, type Clock } from './lib/clock.js';
import { LoginThrottle } from './lib/loginThrottle.js';
import { rejectDeletedAccounts } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { rateLimit } from './middleware/rateLimit.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { NotificationRepository } from './repositories/notificationRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { authRoutes } from './routes/authRoutes.js';
import { bookingRoutes, eventBookingRoutes } from './routes/bookingRoutes.js';
import { eventRoutes } from './routes/eventRoutes.js';
import { notificationRoutes } from './routes/notificationRoutes.js';
import { profileRoutes } from './routes/profileRoutes.js';
import { AccountService } from './services/accountService.js';
import { AuthService } from './services/authService.js';
import { BookingService } from './services/bookingService.js';
import { EventService } from './services/eventService.js';
import { NotificationService } from './services/notificationService.js';
import { ProfileService } from './services/profileService.js';

export interface AppDependencies {
  clock?: Clock;
}

/**
 * Builds the Express app and wires repositories -> services -> routes.
 * Dependencies are injected so tests can control time.
 */
export function createApp({ clock = systemClock }: AppDependencies = {}): Express {
  const users = new UserRepository(pool);
  const events = new EventRepository(pool);
  const bookings = new BookingRepository(pool);
  const notifications = new NotificationRepository(pool);

  const notificationService = new NotificationService(notifications, clock);
  const authService = new AuthService(users, new LoginThrottle(clock));
  const eventService = new EventService(events, bookings, notificationService, clock, withTransaction);
  const bookingService = new BookingService(bookings, events, users, notificationService, clock, withTransaction);
  const profileService = new ProfileService(users);
  const accountService = new AccountService(users, bookings, notifications, clock, withTransaction);

  const app = express();
  // On Render (and most hosts) one proxy sits in front of the API; trust it for the client address.
  if (env.isProduction) app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  // API answers hold personal data, so browsers and proxies must not keep copies.
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', rejectDeletedAccounts((id) => users.isActive(id)));
  app.use('/api/auth', rateLimit({ clock, limit: 50, windowMs: 15 * 60 * 1000 }), authRoutes(authService));
  app.use('/api/events', eventBookingRoutes(bookingService));
  app.use('/api/events', eventRoutes(eventService));
  app.use('/api/bookings', bookingRoutes(bookingService));
  app.use('/api/notifications', notificationRoutes(notificationService));
  app.use('/api/users', profileRoutes(profileService, authService, accountService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
