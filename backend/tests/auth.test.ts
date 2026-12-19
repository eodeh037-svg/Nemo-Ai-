import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, beforeEach, test } from 'node:test';

import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.CLIENT_URL = 'http://localhost:8081';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL = '7d';
process.env.JWT_ISSUER = 'nemo-ai-test-issuer';
process.env.JWT_AUDIENCE = 'nemo-ai-test-audience';

const mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
process.env.MONGODB_URI = mongod.getUri('nemo-auth-test');

const { app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
const { User } = await import('../src/models/User.js');
const { RefreshToken } = await import('../src/models/RefreshToken.js');
const { hashToken } = await import('../src/modules/auth/token.js');

await connectDatabase();
const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
const baseUrl = `http://127.0.0.1:${port}`;

type ApiResult = {
  status: number;
  body: any;
};

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string;
};

const request = async (path: string, options: RequestOptions = {}): Promise<ApiResult> => {
  const headers: Record<string, string> = {};

  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.token) headers.authorization = `Bearer ${options.token}`;

  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
};

const registerUser = async (overrides: Record<string, unknown> = {}) => {
  const payload = {
    name: 'Adaeze Okafor',
    email: `adaeze-${randomUUID()}@example.com`,
    password: 'Password123!',
    ...overrides,
  };

  const result = await request('/api/auth/register', { method: 'POST', body: payload });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return { payload, session: result.body.data };
};

const signTestToken = (
  claims: Record<string, unknown> = {},
  signOptions: jwt.SignOptions = {},
) =>
  jwt.sign(
    {
      sub: '000000000000000000000000',
      type: 'access',
      name: 'Test User',
      email: 'test@example.com',
      emailVerified: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...claims,
    },
    process.env.JWT_ACCESS_SECRET!,
    {
      algorithm: 'HS256',
      expiresIn: '15m',
      issuer: process.env.JWT_ISSUER!,
      audience: process.env.JWT_AUDIENCE!,
      ...signOptions,
    },
  );

beforeEach(async () => {
  await User.deleteMany({});
  await RefreshToken.deleteMany({});
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await disconnectDatabase();
  await mongod.stop();
});

test('validates registration, login and refresh input', async () => {
  const invalidRegister = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'A', email: 'not-an-email', password: 'short' },
  });
  assert.equal(invalidRegister.status, 400);
  assert.equal(invalidRegister.body.success, false);

  const invalidLogin = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'not-an-email', password: 'x' },
  });
  assert.equal(invalidLogin.status, 400);

  const invalidRefresh = await request('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: '' },
  });
  assert.equal(invalidRefresh.status, 400);

  assert.equal(await User.countDocuments(), 0);
});

test('registers a user with normalized email, Argon2id hash and no password hash in response', async () => {
  const { payload, session } = await registerUser({ email: 'Adaeze@Example.COM' });

  assert.equal(session.user.email, 'adaeze@example.com');
  assert.equal(session.user.emailVerified, false);
  assert.equal(session.user.passwordHash, undefined);
  assert.equal(typeof session.accessToken, 'string');
  assert.equal(typeof session.refreshToken, 'string');
  assert.equal(typeof session.expiresIn, 'number');

  const stored = await User.findOne({ email: 'adaeze@example.com' }).select('+passwordHash');
  assert.ok(stored);
  assert.notEqual(stored.passwordHash, payload.password);
  assert.match(stored.passwordHash, /^\$argon2id\$/);

  const duplicate = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'Someone Else', email: 'adaeze@example.com', password: 'Password123!' },
  });
  assert.equal(duplicate.status, 409);
});

test('logs in with generic credential errors and issues a session', async () => {
  const { session } = await registerUser();

  const success = await request('/api/auth/login', {
    method: 'POST',
    body: { email: session.user.email.toUpperCase(), password: 'Password123!' },
  });
  assert.equal(success.status, 200);
  assert.equal(success.body.data.user.id, session.user.id);
  assert.ok(success.body.data.accessToken);

  const wrongPassword = await request('/api/auth/login', {
    method: 'POST',
    body: { email: session.user.email, password: 'WrongPassword123!' },
  });
  const unknownEmail = await request('/api/auth/login', {
    method: 'POST',
    body: { email: 'missing@example.com', password: 'WrongPassword123!' },
  });

  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.deepEqual(wrongPassword.body, unknownEmail.body);
});

test('rotates refresh tokens and rejects replay of the old token', async () => {
  const { session } = await registerUser();

  const rotated = await request('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: session.refreshToken },
  });

  assert.equal(rotated.status, 200);
  assert.equal(rotated.body.data.user.id, session.user.id);
  assert.notEqual(rotated.body.data.refreshToken, session.refreshToken);

  const replay = await request('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: session.refreshToken },
  });
  assert.equal(replay.status, 401);

  const oldRecord = await RefreshToken.findOne({ tokenHash: hashToken(session.refreshToken) });
  assert.ok(oldRecord?.revokedAt);
  assert.equal(oldRecord.replacedByHash, hashToken(rotated.body.data.refreshToken));

  const reuseNew = await request('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: rotated.body.data.refreshToken },
  });
  assert.equal(reuseNew.status, 200);
});

test('logout revokes the refresh token', async () => {
  const { session } = await registerUser();

  const logoutResult = await request('/api/auth/logout', {
    method: 'POST',
    body: { refreshToken: session.refreshToken },
  });
  assert.equal(logoutResult.status, 200);
  assert.equal(logoutResult.body.success, true);

  const stored = await RefreshToken.findOne({ tokenHash: hashToken(session.refreshToken) });
  assert.ok(stored?.revokedAt);

  const refreshResult = await request('/api/auth/refresh', {
    method: 'POST',
    body: { refreshToken: session.refreshToken },
  });
  assert.equal(refreshResult.status, 401);
});

test('protects /me and validates access token issuer, audience, algorithm, type and expiration', async () => {
  const { session } = await registerUser();

  const missingToken = await request('/api/auth/me');
  assert.equal(missingToken.status, 401);
  assert.equal(missingToken.body.message, 'Authentication required.');

  const valid = await request('/api/auth/me', { token: session.accessToken });
  assert.equal(valid.status, 200);
  assert.equal(valid.body.data.user.id, session.user.id);
  assert.equal(valid.body.data.user.passwordHash, undefined);

  const invalidToken = await request('/api/auth/me', { token: 'not-a-jwt' });
  assert.equal(invalidToken.status, 401);

  const wrongIssuer = await request('/api/auth/me', {
    token: signTestToken({}, { issuer: 'wrong-issuer' }),
  });
  assert.equal(wrongIssuer.status, 401);

  const wrongAudience = await request('/api/auth/me', {
    token: signTestToken({}, { audience: 'wrong-audience' }),
  });
  assert.equal(wrongAudience.status, 401);

  const wrongAlgorithm = await request('/api/auth/me', {
    token: jwt.sign({ sub: 'test', type: 'access' }, process.env.JWT_ACCESS_SECRET!, {
      algorithm: 'HS512',
      expiresIn: '15m',
      issuer: process.env.JWT_ISSUER!,
      audience: process.env.JWT_AUDIENCE!,
    }),
  });
  assert.equal(wrongAlgorithm.status, 401);

  const wrongType = await request('/api/auth/me', { token: signTestToken({ type: 'refresh' }) });
  assert.equal(wrongType.status, 401);

  const expired = await request('/api/auth/me', {
    token: signTestToken({}, { expiresIn: -1 }),
  });
  assert.equal(expired.status, 401);
});

test('does not leave an orphan account when session issuance fails during registration', async () => {
  const originalCreate = RefreshToken.create.bind(RefreshToken);
  (RefreshToken as unknown as { create: (...args: unknown[]) => unknown }).create = async () => {
    throw new Error('temporary refresh-token failure');
  };

  const email = `rollback-${randomUUID()}@example.com`;
  try {
    const result = await request('/api/auth/register', {
      method: 'POST',
      body: { name: 'Rollback Test', email, password: 'Password123!' },
    });
    assert.equal(result.status, 500);
    assert.equal(await User.exists({ email }), null);
  } finally {
    (RefreshToken as unknown as { create: typeof originalCreate }).create = originalCreate;
  }

  // The same registration can be retried after the transient failure.
  const retry = await request('/api/auth/register', {
    method: 'POST',
    body: { name: 'Rollback Test', email, password: 'Password123!' },
  });
  assert.equal(retry.status, 201, JSON.stringify(retry.body));
});

test('keeps the health endpoint available and returns JSON 404s', async () => {
  const health = await request('/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.body.success, true);
  assert.equal(health.body.environment, 'test');

  const notFound = await request('/api/does-not-exist');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.success, false);
});
