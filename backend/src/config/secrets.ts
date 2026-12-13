/**
 * Checks the secrets a deployed API depends on. Returns one message per problem, so the
 * server and the seed script can refuse to start with an easily guessed secret.
 */
export function productionSecretProblems({
  jwtSecret,
  adminPassword,
}: {
  jwtSecret: string;
  adminPassword?: string;
}): string[] {
  const problems: string[] = [];
  if (jwtSecret.startsWith('change-me')) problems.push('JWT_SECRET is still the example value. Generate a random one.');
  else if (jwtSecret.length < 32) problems.push('JWT_SECRET must be at least 32 characters long.');

  if (adminPassword !== undefined) {
    if (adminPassword.startsWith('change-me')) problems.push('ADMIN_PASSWORD is still the example value. Choose your own.');
    else if (adminPassword.length < 12) problems.push('ADMIN_PASSWORD must be at least 12 characters long.');
  }
  return problems;
}

/** Stops the process in production when a secret is weak. Does nothing in development and tests. */
export function assertProductionSecrets(isProduction: boolean, secrets: Parameters<typeof productionSecretProblems>[0]): void {
  if (!isProduction) return;
  const problems = productionSecretProblems(secrets);
  if (problems.length) throw new Error(`Refusing to start with weak secrets:\n- ${problems.join('\n- ')}`);
}
