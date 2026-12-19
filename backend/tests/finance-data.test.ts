import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, beforeEach, test } from 'node:test';

import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.PORT = '5003';
process.env.CLIENT_URL = 'http://localhost:8081';
process.env.JWT_ACCESS_SECRET = 'a-secure-access-secret-for-tests-123456';
process.env.JWT_REFRESH_SECRET = 'a-different-secure-refresh-secret-for-tests-123456';
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL = '7d';
process.env.JWT_ISSUER = 'nemo-ai-backend';
process.env.JWT_AUDIENCE = 'nemo-ai-client';

const mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
process.env.MONGODB_URI = mongod.getUri('nemo-finance-data-test');

const { app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
const { User } = await import('../src/models/User.js');
const { FinanceTransaction } = await import('../src/modules/finance-data/financeTransaction.model.js');
const { SavingsGoal } = await import('../src/modules/finance-data/savingsGoal.model.js');
const { Budget } = await import('../src/modules/finance-data/budget.model.js');
const { Bill } = await import('../src/modules/finance-data/bill.model.js');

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

const registerUser = async () => {
  const payload = {
    name: 'Adaeze Okafor',
    email: `adaeze-${randomUUID()}@example.com`,
    password: 'Password123!',
  };
  const result = await request('/api/auth/register', { method: 'POST', body: payload });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return {
    token: result.body.data.accessToken as string,
    userId: result.body.data.user.id as string,
  };
};

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    FinanceTransaction.deleteMany({}),
    SavingsGoal.deleteMany({}),
    Budget.deleteMany({}),
    Bill.deleteMany({}),
  ]);
});

after(async () => {
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  await disconnectDatabase();
  await mongod.stop();
});

test('requires authentication for every finance-data endpoint', async () => {
  const endpoints: { path: string; method?: string; body?: unknown }[] = [
    { path: '/api/finance-data/transactions' },
    { path: '/api/finance-data/transactions', method: 'POST', body: { name: 'x', category: 'Other', amount: -1, date: '2026-12-01' } },
    { path: '/api/finance-data/goals' },
    { path: '/api/finance-data/goals', method: 'POST', body: { name: 'x', target: 1, targetDate: '2026-12-01' } },
    { path: '/api/finance-data/goals/000000000000000000000000/savings', method: 'POST', body: { amount: 1 } },
    { path: '/api/finance-data/budgets' },
    { path: '/api/finance-data/budgets', method: 'POST', body: { limits: [] } },
    { path: '/api/finance-data/bills/000000000000000000000000/paid', method: 'PATCH', body: { paid: true } },
  ];

  for (const endpoint of endpoints) {
    const result = await request(endpoint.path, {
      method: endpoint.method,
      body: endpoint.body,
    });
    assert.equal(result.status, 401, `${endpoint.method ?? 'GET'} ${endpoint.path}`);
  }
});

test('creates a real transaction and validates its input', async () => {
  const { token } = await registerUser();

  const invalid = await request('/api/finance-data/transactions', {
    method: 'POST',
    token,
    body: { name: 'Shoprite', category: 'Not a category', amount: -100, date: '2026-12-01' },
  });
  assert.equal(invalid.status, 400);

  const created = await request('/api/finance-data/transactions', {
    method: 'POST',
    token,
    body: { name: 'Shoprite', category: 'Food & dining', amount: -12400, date: '2026-12-01' },
  });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.data.name, 'Shoprite');
  assert.equal(created.body.data.amount, -12400);
  assert.equal(created.body.data.category, 'Food & dining');

  const listed = await request('/api/finance-data/transactions', { token });
  assert.equal(listed.status, 200);
  assert.equal(listed.body.data.total, 1);
  assert.equal(listed.body.data.items[0].name, 'Shoprite');
});

test('isolates transactions, goals, and budgets between users', async () => {
  const alice = await registerUser();
  const bob = await registerUser();

  await request('/api/finance-data/transactions', {
    method: 'POST',
    token: alice.token,
    body: { name: 'Alice only', category: 'Other', amount: -500, date: '2026-12-01' },
  });
  const bobTransactions = await request('/api/finance-data/transactions', { token: bob.token });
  assert.equal(bobTransactions.body.data.total, 0);

  const goal = await request('/api/finance-data/goals', {
    method: 'POST',
    token: alice.token,
    body: { name: 'Emergency fund', target: 250000, saved: 10000, targetDate: '2027-01-01' },
  });
  assert.equal(goal.status, 201, JSON.stringify(goal.body));
  const bobGoals = await request('/api/finance-data/goals', { token: bob.token });
  assert.equal(bobGoals.body.data.goals.length, 0);

  const limits = [{ category: 'Food & dining', limit: 50000 }];
  await request('/api/finance-data/budgets', { method: 'POST', token: alice.token, body: { limits } });
  const bobBudgets = await request('/api/finance-data/budgets', { token: bob.token });
  assert.equal(bobBudgets.body.data.budgets['Food & dining'], 0);
});

test('cannot add savings to another user\'s goal', async () => {
  const alice = await registerUser();
  const bob = await registerUser();

  const created = await request('/api/finance-data/goals', {
    method: 'POST',
    token: alice.token,
    body: { name: 'Emergency fund', target: 250000, targetDate: '2027-01-01' },
  });
  const goalId = created.body.data.id as string;

  const attack = await request(`/api/finance-data/goals/${goalId}/savings`, {
    method: 'POST',
    token: bob.token,
    body: { amount: 999999 },
  });
  assert.equal(attack.status, 404);

  const goal = await SavingsGoal.findById(goalId).lean();
  assert.equal(goal?.saved, 0);
});

test('cannot mark another user\'s bill as paid', async () => {
  const alice = await registerUser();
  const bob = await registerUser();

  const bill = await Bill.create({
    userId: alice.userId,
    name: 'Internet',
    amount: 40000,
    dueDate: new Date('2026-12-05T00:00:00.000Z'),
    paid: false,
  });

  const attack = await request(`/api/finance-data/bills/${String(bill._id)}/paid`, {
    method: 'PATCH',
    token: bob.token,
    body: { paid: true },
  });
  assert.equal(attack.status, 404);

  const stored = await Bill.findById(bill._id).lean();
  assert.equal(stored?.paid, false);
});
