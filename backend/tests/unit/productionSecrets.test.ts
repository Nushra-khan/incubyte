import { describe, expect, it } from 'vitest';
import { productionSecretProblems } from '../../src/config/secrets.js';

const strong = { jwtSecret: 'a'.repeat(16) + 'B9$kQ2!zL7@xW4#m' + 'c'.repeat(8), adminPassword: 'Tr41n-Platform-Nine' };

describe('productionSecretProblems', () => {
  it('accepts a long JWT secret and a strong admin password', () => {
    expect(productionSecretProblems(strong)).toEqual([]);
  });

  it('rejects a JWT secret shorter than 32 characters', () => {
    expect(productionSecretProblems({ ...strong, jwtSecret: 'short-secret' })).toEqual([
      'JWT_SECRET must be at least 32 characters long.',
    ]);
  });

  it('rejects the placeholder values from .env.example', () => {
    const problems = productionSecretProblems({
      jwtSecret: 'change-me-to-a-long-random-string-please',
      adminPassword: 'change-me-admin-password',
    });
    expect(problems).toEqual([
      'JWT_SECRET is still the example value. Generate a random one.',
      'ADMIN_PASSWORD is still the example value. Choose your own.',
    ]);
  });

  it('rejects an admin password shorter than 12 characters', () => {
    expect(productionSecretProblems({ ...strong, adminPassword: 'short-pw' })).toEqual([
      'ADMIN_PASSWORD must be at least 12 characters long.',
    ]);
  });

  it('only checks the admin password when one is given', () => {
    expect(productionSecretProblems({ jwtSecret: strong.jwtSecret })).toEqual([]);
  });
});
