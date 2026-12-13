// On Vercel the whole API runs as this one serverless function. vercel.json sends every /api/*
// request here, and Express routes it as usual. The code is the backend's compiled output,
// built during the Vercel build (see "buildCommand" in vercel.json).
import { env } from '../backend/dist/config/env.js';
import { assertProductionSecrets } from '../backend/dist/config/secrets.js';
import { createApp } from '../backend/dist/app.js';

assertProductionSecrets(env.isProduction, { jwtSecret: env.jwtSecret });

export default createApp();
