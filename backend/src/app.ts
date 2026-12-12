import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { pool, withTransaction } from './db/pool.js';
import { systemClock, type Clock } from './lib/clock.js';
import { LoginThrottle } from './lib/loginThrottle.js';
import { rejectDeletedAccounts } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { authRoutes } from './routes/authRoutes.js';
import { bookingRoutes, eventBookingRoutes } from './routes/bookingRoutes.js';
import { eventRoutes } from './routes/eventRoutes.js';
import { profileRoutes } from './routes/profileRoutes.js';
import { AccountService } from './services/accountService.js';
import { AuthService } from './services/authService.js';
import { BookingService } from './services/bookingService.js';
import { EventService } from './services/eventService.js';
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

  const authService = new AuthService(users, new LoginThrottle(clock));
  const eventService = new EventService(events, clock);
  const bookingService = new BookingService(bookings, events, clock, withTransaction);
  const profileService = new ProfileService(users);
  const accountService = new AccountService(users, bookings, clock, withTransaction);

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use('/api', rejectDeletedAccounts((id) => users.isActive(id)));
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', eventBookingRoutes(bookingService));
  app.use('/api/events', eventRoutes(eventService));
  app.use('/api/bookings', bookingRoutes(bookingService));
  app.use('/api/users', profileRoutes(profileService, authService, accountService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
