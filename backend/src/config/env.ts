import 'dotenv/config';

/** Reads a required environment variable and fails fast when it is missing. */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable ${name}`);
  }
  return value;
}

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  port: Number(process.env.PORT ?? 4000),
  databaseUrl: isTest ? required('TEST_DATABASE_URL') : required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  isProduction: process.env.NODE_ENV === 'production',
};
