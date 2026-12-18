import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, beforeEach, test } from 'node:test';

import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.PORT = '5002';
process.env.CLIENT_URL = 'http://localhost:8081';
process.env.JWT_ACCESS_SECRET = 'a-secure-access-secret-for-tests-123456';
process.env.JWT_REFRESH_SECRET = 'a-different-secure-refresh-secret-for-tests-123456';
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL = '7d';
process.env.JWT_ISSUER = 'nemo-ai-backend';
process.env.JWT_AUDIENCE = 'nemo-ai-client';

const mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
process.env.MONGODB_URI = mongod.getUri('nemo-financial-profile-test');

const { app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
const { FinancialProfile } = await import('../src/modules/financial-profile/financialProfile.model.js');
const { User } = await import('../src/models/User.js');

await connectDatabase();
const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
const baseUrl = `http://127.0.0.1:${port}`;

type ApiResult = { status: number; body: any };

type RequestOptions = {
  method?: string;
  body?: unknown;
  token?: string;
};

const request = async (path: string, options: RequestOptions = {}): Promise<ApiResult> => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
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
  return { payload, token: result.body.data.accessToken as string, userId: result.body.data.user.id as string };
};

beforeEach(async () => {
  await User.deleteMany({});
  await FinancialProfile.deleteMany({});
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  await disconnectDatabase();
  await mongod.stop();
});

test('requires authentication for every financial profile endpoint', async () => {
  const getResult = await request('/api/financial-profile');
  const putResult = await request('/api/financial-profile', { method: 'PUT', body: { currency: 'USD' } });
  const completeResult = await request('/api/financial-profile/complete', {
    method: 'POST',
    body: { monthlyIncome: 100, currency: 'USD', payFrequency: 'monthly' },
  });

  assert.equal(getResult.status, 401);
  assert.equal(putResult.status, 401);
  assert.equal(completeResult.status, 401);
});

test('returns null when the authenticated user has no financial profile', async () => {
  const { token } = await registerUser();
  const result = await request('/api/financial-profile', { token });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { success: true, data: { profile: null } });
});

test('validates profile updates and rejects untrusted userId values', async () => {
  const { token } = await registerUser();

  const invalidCurrency = await request('/api/financial-profile', {
    method: 'PUT',
    token,
    body: { currency: 'XYZ' },
  });
  const negativeIncome = await request('/api/financial-profile', {
    method: 'PUT',
    token,
    body: { monthlyIncome: -1 },
  });
  const invalidFrequency = await request('/api/financial-profile', {
    method: 'PUT',
    token,
    body: { payFrequency: 'yearly' },
  });
  const emptyUpdate = await request('/api/financial-profile', { method: 'PUT', token, body: {} });
  const suppliedUserId = await request('/api/financial-profile', {
    method: 'PUT',
    token,
    body: { userId: randomUUID(), currency: 'USD' },
  });

  for (const result of [invalidCurrency, negativeIncome, invalidFrequency, emptyUpdate, suppliedUserId]) {
    assert.equal(result.status, 400, JSON.stringify(result.body));
    assert.equal(result.body.success, false);
  }

  assert.equal(await FinancialProfile.countDocuments(), 0);
});

test('creates and partially updates the authenticated user profile', async () => {
  const { token, userId } = await registerUser();

  const create = await request('/api/financial-profile', {
    method: 'PUT',
    token,
    body: {
      currency: 'usd',
      monthlyIncome: 2400,
      payFrequency: 'biweekly',
      financialGoals: ['Emergency fund'],
    },
  });

  assert.equal(create.status, 200, JSON.stringify(create.body));
  const created = create.body.data.profile;
  assert.equal(created.userId, userId);
  assert.equal(created.currency, 'USD');
  assert.equal(created.monthlyIncome, 2400);
  assert.equal(created.monthlyFixedExpenses, 0);
  assert.equal(created.onboardingCompleted, false);
  assert.equal(created.onboardingStep, 0);

  const update = await request('/api/financial-profile', {
    method: 'PUT',
    token,
    body: { monthlySavingsTarget: 300, onboardingStep: 3 },
  });

  assert.equal(update.status, 200, JSON.stringify(update.body));
  assert.equal(update.body.data.profile.monthlySavingsTarget, 300);
  assert.equal(update.body.data.profile.onboardingStep, 3);
  assert.equal(update.body.data.profile.currency, 'USD');
  assert.deepEqual(update.body.data.profile.financialGoals, ['Emergency fund']);

  const get = await request('/api/financial-profile', { token });
  assert.equal(get.body.data.profile.id, created.id);
  assert.equal(await FinancialProfile.countDocuments(), 1);
});

test('isolates profiles between authenticated users', async () => {
  const alice = await registerUser();
  const bob = await registerUser();

  await request('/api/financial-profile', {
    method: 'PUT',
    token: alice.token,
    body: { currency: 'NGN', monthlyIncome: 500000 },
  });
  await request('/api/financial-profile', {
    method: 'PUT',
    token: bob.token,
    body: { currency: 'KES', monthlyIncome: 120000 },
  });

  const aliceResult = await request('/api/financial-profile', { token: alice.token });
  const bobResult = await request('/api/financial-profile', { token: bob.token });

  assert.equal(aliceResult.body.data.profile.userId, alice.userId);
  assert.equal(bobResult.body.data.profile.userId, bob.userId);
  assert.notEqual(aliceResult.body.data.profile.id, bobResult.body.data.profile.id);
  assert.equal(aliceResult.body.data.profile.currency, 'NGN');
  assert.equal(bobResult.body.data.profile.currency, 'KES');
});

test('completes onboarding with validated answers', async () => {
  const { token, userId } = await registerUser();

  const result = await request('/api/financial-profile/complete', {
    method: 'POST',
    token,
    body: {
      monthlyIncome: 300000,
      currency: 'ngn',
      payFrequency: 'monthly',
      monthlyFixedExpenses: 90000,
      monthlyVariableExpenses: 67000,
      monthlySavingsTarget: 50000,
      financialGoals: ['Build an emergency fund', 'Buy a home'],
      financialChallenges: ['Tracking expenses'],
    },
  });

  assert.equal(result.status, 200, JSON.stringify(result.body));
  const profile = result.body.data.profile;
  assert.equal(profile.userId, userId);
  assert.equal(profile.currency, 'NGN');
  assert.equal(profile.payFrequency, 'monthly');
  assert.equal(profile.monthlyFixedExpenses, 90000);
  assert.equal(profile.monthlyVariableExpenses, 67000);
  assert.equal(profile.monthlySavingsTarget, 50000);
  assert.deepEqual(profile.financialGoals, ['Build an emergency fund', 'Buy a home']);
  assert.equal(profile.onboardingCompleted, true);
  assert.equal(profile.onboardingStep, 7);

  const invalid = await request('/api/financial-profile/complete', {
    method: 'POST',
    token,
    body: { monthlyIncome: -1, currency: 'USD', payFrequency: 'monthly' },
  });
  assert.equal(invalid.status, 400);

  const get = await request('/api/financial-profile', { token });
  assert.equal(get.body.data.profile.onboardingCompleted, true);
});
