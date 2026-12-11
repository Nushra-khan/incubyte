// Runs before every test file: point the app at the test database and give it a JWT secret.
process.env.NODE_ENV = 'test';
process.env.TEST_DATABASE_URL ??= 'postgres://tickets:tickets@localhost:5432/tickets_test';
process.env.JWT_SECRET ??= 'test-secret-do-not-use-in-production';
