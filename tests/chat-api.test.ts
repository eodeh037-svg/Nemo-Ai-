import assert from 'node:assert/strict';
import { after, beforeEach, test } from 'node:test';

process.env.EXPO_PUBLIC_API_URL = 'https://nemo-api.test';

const { api, ApiRequestError } = await import('../src/lib/api.ts');

type FetchInput = Parameters<typeof fetch>[0];
type FetchHandler = (url: string, init: RequestInit) => Response | Promise<Response>;

const originalFetch = globalThis.fetch;
let calls: Array<{ url: string; init: RequestInit }> = [];
let handler: FetchHandler = () => json({ success: true, data: {} });

function json(payload: unknown, status = 200): Response {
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
  const options = init ?? {};
  calls.push({ url, init: options });
  return handler(url, options);
}) as typeof fetch;

beforeEach(() => {
  calls = [];
  handler = () => json({ success: true, data: {} });
});

after(() => {
  globalThis.fetch = originalFetch;
});

test('chat.send posts to /api/chat with the bearer token and no Groq credential', async () => {
  handler = (url, init) => {
    assert.equal(url, 'https://nemo-api.test/api/chat');
    assert.equal(init.method, 'POST');
    const headers = init.headers as Record<string, string>;
    assert.equal(headers.Authorization, 'Bearer access-token-123');
    assert.equal(headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(String(init.body)), {
      conversationId: 'conv-1',
      message: 'Hello Nemo!',
    });
    return json({
      success: true,
      data: {
        conversation: { id: 'conv-1', userId: 'user-1', title: 'Hello', lastMessageAt: '2026-01-01T00:00:00.000Z' },
        message: { id: 'msg-1', conversationId: 'conv-1', userId: 'user-1', role: 'assistant', content: 'Hello from Nemo' },
      },
    });
  };

  const result = await api.chat.send('access-token-123', {
    conversationId: 'conv-1',
    message: 'Hello Nemo!',
  });

  assert.equal(calls.length, 1);
  assert.equal(result.conversation.id, 'conv-1');
  assert.equal(result.message.role, 'assistant');
  assert.equal(result.message.content, 'Hello from Nemo');

  const serializedRequest = JSON.stringify(calls);
  assert.equal(serializedRequest.includes('groq-secret-should-never-appear'), false);
  assert.equal(serializedRequest.toLowerCase().includes('groq_api_key'), false);
});

test('chat.conversations requests the paginated history endpoint', async () => {
  handler = (url, init) => {
    assert.equal(url, 'https://nemo-api.test/api/chat/conversations?page=2&limit=5');
    assert.equal(init.method, 'GET');
    assert.equal((init.headers as Record<string, string>).Authorization, 'Bearer access-token-123');
    return json({
      success: true,
      data: {
        items: [
          { id: 'conv-1', userId: 'user-1', title: 'Budget help', lastMessageAt: '2026-01-01T00:00:00.000Z' },
        ],
        page: 2,
        limit: 5,
        hasMore: true,
      },
    });
  };

  const page = await api.chat.conversations('access-token-123', { page: 2, limit: 5 });

  assert.equal(page.items.length, 1);
  assert.equal(page.items[0].title, 'Budget help');
  assert.equal(page.page, 2);
  assert.equal(page.hasMore, true);
});

test('chat.conversation loads messages through the detail endpoint', async () => {
  handler = (url, init) => {
    assert.match(url, /^https:\/\/nemo-api\.test\/api\/chat\/conversations\/conv-1\?/);
    assert.match(url, /limit=25/);
    assert.match(url, /before=/);
    assert.equal(init.method, 'GET');
    assert.equal((init.headers as Record<string, string>).Authorization, 'Bearer access-token-123');
    return json({
      success: true,
      data: {
        conversation: { id: 'conv-1', userId: 'user-1', title: 'Budget help', lastMessageAt: '2026-01-01T00:00:00.000Z' },
        messages: [
          { id: 'm1', conversationId: 'conv-1', userId: 'user-1', role: 'user', content: 'How am I doing?' },
          { id: 'm2', conversationId: 'conv-1', userId: 'user-1', role: 'assistant', content: 'Let’s take a look.' },
        ],
        hasMore: false,
      },
    });
  };

  const detail = await api.chat.conversation('access-token-123', 'conv-1', {
    limit: 25,
    before: '2026-01-01T00:00:00.000Z',
  });

  assert.deepEqual(detail.messages.map((message) => message.role), ['user', 'assistant']);
  assert.equal(detail.conversation.id, 'conv-1');
  assert.equal(detail.hasMore, false);
});

test('chat.deleteConversation sends an authenticated DELETE request', async () => {
  handler = (url, init) => {
    assert.equal(url, 'https://nemo-api.test/api/chat/conversations/conv-1');
    assert.equal(init.method, 'DELETE');
    assert.equal((init.headers as Record<string, string>).Authorization, 'Bearer access-token-123');
    return json({ success: true, message: 'Conversation deleted.', data: { id: 'conv-1' } });
  };

  const result = await api.chat.deleteConversation('access-token-123', 'conv-1');

  assert.equal(result.id, 'conv-1');
});

test('chat.send exposes rate limits without leaking provider details', async () => {
  handler = () =>
    json(
      {
        success: false,
        message: 'The AI provider is rate limiting requests. Please try again shortly.',
        detail: 'internal-provider-error-must-not-appear',
      },
      429,
    );

  await assert.rejects(
    () => api.chat.send('access-token-123', { message: 'Hello' }),
    (error: unknown) => {
      assert.ok(error instanceof ApiRequestError);
      assert.equal(error.status, 429);
      assert.match(error.message, /rate limiting/i);
      assert.equal(error.message.includes('internal-provider-error'), false);
      return true;
    },
  );
});

test('chat.send maps transport failures to a network error', async () => {
  handler = () => {
    throw new Error('socket closed');
  };

  await assert.rejects(
    () => api.chat.send('access-token-123', { message: 'Hello' }),
    (error: unknown) => {
      assert.ok(error instanceof ApiRequestError);
      assert.equal(error.kind, 'network');
      return true;
    },
  );
});
