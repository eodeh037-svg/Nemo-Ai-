import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { after, beforeEach, test } from 'node:test';

import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.NODE_ENV = 'test';
process.env.PORT = '5003';
process.env.CLIENT_URL = 'http://localhost:8081';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-0123456789abcdef';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-0123456789abcdef';
process.env.JWT_ACCESS_TTL = '15m';
process.env.JWT_REFRESH_TTL = '7d';
process.env.JWT_ISSUER = 'nemo-ai-test-issuer';
process.env.JWT_AUDIENCE = 'nemo-ai-test-audience';
process.env.AI_PROVIDER = 'groq';
process.env.GROQ_MODEL = 'openai/gpt-oss-120b';
process.env.GROQ_API_KEY = 'test-groq-key-placeholder';
process.env.AI_REQUEST_TIMEOUT_MS = '50';

const mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
process.env.MONGODB_URI = mongod.getUri('nemo-chat-test');

const { app } = await import('../src/app.js');
const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
const { User } = await import('../src/models/User.js');
const { FinancialProfile } = await import(
  '../src/modules/financial-profile/financialProfile.model.js'
);
const { ChatConversation } = await import('../src/modules/chat/chatConversation.model.js');
const { ChatMessage } = await import('../src/modules/chat/chatMessage.model.js');

await connectDatabase();
const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;
const baseUrl = `http://127.0.0.1:${port}`;

const GROQ_PREFIX = 'https://api.groq.com/openai/v1/';
const originalFetch = globalThis.fetch;

type FetchInput = Parameters<typeof fetch>[0];
type GroqHandler = (init: RequestInit) => Response | Promise<Response>;
type RecordedGroqCall = { url: string; init: RequestInit };

let groqHandler: GroqHandler = () => groqJson({ choices: [{ message: { content: 'Nemo mock reply' } }] });
let groqCalls: RecordedGroqCall[] = [];

function groqJson(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function requestUrl(input: FetchInput): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.toString();
  return input.url;
}

globalThis.fetch = (async (input: FetchInput, init?: RequestInit) => {
  const url = requestUrl(input);
  if (url.startsWith(GROQ_PREFIX)) {
    const options = init ?? {};
    groqCalls.push({ url, init: options });
    return groqHandler(options);
  }
  return originalFetch(input, init);
}) as typeof fetch;

type ApiResult = { status: number; body: any };
type RequestOptions = { method?: string; body?: unknown; token?: string; query?: string };

const request = async (path: string, options: RequestOptions = {}): Promise<ApiResult> => {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (options.token) headers.authorization = `Bearer ${options.token}`;

  const response = await fetch(
    `${baseUrl}${path}${options.query ?? ''}`,
    {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    },
  );

  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
};

const registerUser = async () => {
  const result = await request('/api/auth/register', {
    method: 'POST',
    body: {
      name: 'Adaeze Okafor',
      email: `adaeze-${randomUUID()}@example.com`,
      password: 'Password123!',
    },
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  return {
    token: result.body.data.accessToken as string,
    userId: result.body.data.user.id as string,
  };
};

const completeProfile = async (token: string, overrides: Record<string, unknown> = {}) => {
  const result = await request('/api/financial-profile/complete', {
    method: 'POST',
    token,
    body: {
      monthlyIncome: 300000,
      currency: 'NGN',
      payFrequency: 'monthly',
      monthlyFixedExpenses: 90000,
      monthlyVariableExpenses: 67000,
      monthlySavingsTarget: 50000,
      financialGoals: ['Build an emergency fund'],
      financialChallenges: ['Irregular income'],
      ...overrides,
    },
  });
  assert.equal(result.status, 200, JSON.stringify(result.body));
};

const lastGroqBody = () => {
  const call = groqCalls.at(-1);
  assert.ok(call, 'Expected a Groq request.');
  const body = call.init.body;
  assert.equal(typeof body, 'string');
  return JSON.parse(String(body)) as {
    model: string;
    messages: Array<{ role: string; content: string }>;
  };
};

beforeEach(async () => {
  await User.deleteMany({});
  await FinancialProfile.deleteMany({});
  await ChatConversation.deleteMany({});
  await ChatMessage.deleteMany({});
  groqCalls = [];
  groqHandler = () => groqJson({ choices: [{ message: { content: 'Nemo mock reply' } }] });
});

after(async () => {
  globalThis.fetch = originalFetch;
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  await disconnectDatabase();
  await mongod.stop();
});

test('requires authentication for every chat endpoint', async () => {
  const fakeId = '000000000000000000000000';

  const send = await request('/api/chat', { method: 'POST', body: { message: 'Hello' } });
  const list = await request('/api/chat/conversations');
  const get = await request(`/api/chat/conversations/${fakeId}`);
  const remove = await request(`/api/chat/conversations/${fakeId}`, { method: 'DELETE' });

  for (const result of [send, list, get, remove]) {
    assert.equal(result.status, 401);
    assert.equal(result.body.success, false);
  }
  assert.equal(groqCalls.length, 0);
});

test('sends a reply, persists both messages, and supplies user-stored financial context', async () => {
  const { token, userId } = await registerUser();
  await completeProfile(token);

  const result = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: 'How should I budget this month?' },
  });

  assert.equal(result.status, 200, JSON.stringify(result.body));
  assert.equal(result.body.success, true);
  assert.equal(result.body.data.message.role, 'assistant');
  assert.equal(result.body.data.message.content, 'Nemo mock reply');
  assert.equal(result.body.data.conversation.userId, userId);
  assert.equal(groqCalls.length, 1);

  const call = groqCalls[0];
  assert.equal(call.url, `${GROQ_PREFIX}chat/completions`);
  const headers = call.init.headers as Record<string, string>;
  assert.ok(headers.Authorization.startsWith('Bearer '));
  assert.notEqual(headers.Authorization, 'Bearer ');

  const groqBody = lastGroqBody();
  assert.equal(groqBody.model, process.env.GROQ_MODEL);
  assert.equal(groqBody.messages.at(-1)?.role, 'user');
  assert.equal(groqBody.messages.at(-1)?.content, 'How should I budget this month?');

  const systemPrompt = groqBody.messages[0].content;
  assert.match(systemPrompt, /self-reported/i);
  assert.match(systemPrompt, /estimate/i);
  assert.match(systemPrompt, /NGN/);
  assert.match(systemPrompt, /300,000/);
  assert.match(systemPrompt, /Build an emergency fund/);
  assert.match(systemPrompt, /Irregular income/);

  // No credential or provider payload may leak into the client response.
  assert.equal(String(call.init.body).includes(process.env.GROQ_API_KEY!), false);
  assert.equal(JSON.stringify(result.body).includes(process.env.GROQ_API_KEY!), false);

  const conversationId = result.body.data.conversation.id as string;
  const history = await request(`/api/chat/conversations/${conversationId}`, { token });
  assert.equal(history.status, 200);
  assert.deepEqual(
    history.body.data.messages.map((message: { role: string }) => message.role),
    ['user', 'assistant'],
  );

  const list = await request('/api/chat/conversations', { token, query: '?limit=10&page=1' });
  assert.equal(list.status, 200);
  assert.equal(list.body.data.items.length, 1);
  assert.equal(list.body.data.hasMore, false);
  assert.equal(await ChatMessage.countDocuments(), 2);
});

test('cleans markdown formatting from provider replies before returning and storing them', async () => {
  const { token } = await registerUser();
  await completeProfile(token);

  groqHandler = () =>
    groqJson({
      choices: [
        {
          message: {
            content: [
              '### Budget snapshot',
              '',
              '**Income:** NGN 300,000',
              '**Spent so far:** NGN 120,000 (40%)',
              '',
              '- Cut food spending by NGN 10,000',
              '- Keep your savings target of NGN 50,000',
              '',
              'This is an estimate, not a guarantee.',
            ].join('\n'),
          },
        },
      ],
    });

  const result = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: 'How am I doing?' },
  });

  assert.equal(result.status, 200, JSON.stringify(result.body));
  const content = result.body.data.message.content as string;
  assert.equal(content.includes('**'), false);
  assert.equal(content.includes('###'), false);
  assert.match(content, /Budget snapshot/);
  assert.match(content, /Income: NGN 300,000/);
  assert.match(content, /Spent so far: NGN 120,000 \(40%\)/);
  assert.match(content, /• Cut food spending by NGN 10,000/);
  assert.match(content, /• Keep your savings target of NGN 50,000/);
  assert.match(content, /This is an estimate, not a guarantee\./);

  const conversationId = result.body.data.conversation.id as string;
  const history = await request(`/api/chat/conversations/${conversationId}`, { token });
  assert.equal(history.status, 200);
  const stored = history.body.data.messages[1].content as string;
  assert.equal(stored, content);
});

test('isolates conversations between users and only deletes owned conversations', async () => {
  const alice = await registerUser();
  const bob = await registerUser();

  const sent = await request('/api/chat', {
    method: 'POST',
    token: alice.token,
    body: { message: 'Private conversation' },
  });
  assert.equal(sent.status, 200);
  const conversationId = sent.body.data.conversation.id as string;

  const bobGet = await request(`/api/chat/conversations/${conversationId}`, { token: bob.token });
  const bobDelete = await request(`/api/chat/conversations/${conversationId}`, {
    method: 'DELETE',
    token: bob.token,
  });
  const bobSend = await request('/api/chat', {
    method: 'POST',
    token: bob.token,
    body: { conversationId, message: 'Let me in' },
  });
  const bobList = await request('/api/chat/conversations', { token: bob.token });

  assert.equal(bobGet.status, 404);
  assert.equal(bobDelete.status, 404);
  assert.equal(bobSend.status, 404);
  assert.equal(bobList.body.data.items.length, 0);

  const aliceGet = await request(`/api/chat/conversations/${conversationId}`, { token: alice.token });
  assert.equal(aliceGet.status, 200);

  const removed = await request(`/api/chat/conversations/${conversationId}`, {
    method: 'DELETE',
    token: alice.token,
  });
  assert.equal(removed.status, 200);
  assert.equal(removed.body.data.id, conversationId);
  assert.equal((await request(`/api/chat/conversations/${conversationId}`, { token: alice.token })).status, 404);
  assert.equal(await ChatMessage.countDocuments(), 0);
});

test('does not invent financial details for users without a completed profile', async () => {
  const { token } = await registerUser();

  const result = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: 'Can you set a budget for me?' },
  });

  assert.equal(result.status, 200, JSON.stringify(result.body));
  const systemPrompt = lastGroqBody().messages[0].content;
  assert.match(systemPrompt, /incomplete/i);
  assert.doesNotMatch(systemPrompt, /Monthly income/);
  assert.doesNotMatch(systemPrompt, /300,000/);
  assert.doesNotMatch(systemPrompt, /₦/);
});

test('maps provider rate limits to a safe error without saving a half exchange', async () => {
  groqHandler = () =>
    groqJson({ error: { message: 'provider-detail-must-not-leak' } }, 429);
  const { token } = await registerUser();

  const result = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: 'Hello Nemo' },
  });

  assert.equal(result.status, 429);
  assert.equal(result.body.success, false);
  assert.match(result.body.message, /rate limiting/i);
  assert.equal(JSON.stringify(result.body).includes('provider-detail-must-not-leak'), false);
  assert.equal(await ChatConversation.countDocuments(), 0);
  assert.equal(await ChatMessage.countDocuments(), 0);
});

test('handles malformed provider responses', async () => {
  groqHandler = () => new Response('not-json', { status: 200 });
  const { token } = await registerUser();

  const result = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: 'Hello Nemo' },
  });

  assert.equal(result.status, 502);
  assert.equal(result.body.success, false);
  // Existing app middleware masks all 5xx messages rather than exposing provider details.
  assert.equal(result.body.message, 'Internal server error.');
  assert.equal(await ChatMessage.countDocuments(), 0);
});

test('returns a gateway timeout when the provider stalls', async () => {
  groqHandler = (init) =>
    new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    });
  const { token } = await registerUser();

  const result = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: 'Hello Nemo' },
  });

  assert.equal(result.status, 504);
  assert.equal(result.body.success, false);
  assert.equal(result.body.message, 'Internal server error.');
  assert.equal(await ChatMessage.countDocuments(), 0);
});

test('validates chat input and conversation ids', async () => {
  const { token } = await registerUser();

  const emptyMessage = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: '   ' },
  });
  const unknownField = await request('/api/chat', {
    method: 'POST',
    token,
    body: { message: 'Hello', userId: '000000000000000000000000' },
  });
  const badId = await request('/api/chat/conversations/not-an-id', { token });
  const badPage = await request('/api/chat/conversations', { token, query: '?page=0' });

  assert.equal(emptyMessage.status, 400);
  assert.equal(unknownField.status, 400);
  assert.equal(badId.status, 400);
  assert.equal(badPage.status, 400);
  assert.equal(groqCalls.length, 0);
});
