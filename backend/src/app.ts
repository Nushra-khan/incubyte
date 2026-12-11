import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { pool } from './db/pool.js';
import { systemClock, type Clock } from './lib/clock.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { EventRepository } from './repositories/eventRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { authRoutes } from './routes/authRoutes.js';
import { eventRoutes } from './routes/eventRoutes.js';
import { AuthService } from './services/authService.js';
import { EventService } from './services/eventService.js';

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
  const authService = new AuthService(users);
  const eventService = new EventService(events, clock);

  const app = express();
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', eventRoutes(eventService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
