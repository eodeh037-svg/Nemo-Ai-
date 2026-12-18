import assert from 'node:assert/strict';
import test from 'node:test';

import {
  chatReducer,
  friendlyChatError,
  initialChatState,
  messagesFromApi,
  type ChatState,
} from '../src/lib/chat-state.ts';

test('starting a message adds an optimistic turn and blocks duplicates while thinking', () => {
  const started = chatReducer(initialChatState, {
    type: 'send-started',
    text: '  Hello Nemo  ',
  });

  assert.equal(started.messages.length, 1);
  assert.equal(started.messages[0].by, 'you');
  assert.equal(started.messages[0].text, 'Hello Nemo');
  assert.equal(started.messages[0].status, 'sending');
  assert.equal(started.thinking, true);

  const duplicate = chatReducer(started, { type: 'send-started', text: 'Another message' });
  assert.equal(duplicate, started);
});

test('a successful send finalizes the optimistic message and appends the reply', () => {
  let state = chatReducer(initialChatState, { type: 'send-started', text: 'How am I doing?' });
  state = chatReducer(state, {
    type: 'send-succeeded',
    conversationId: 'conv-1',
    reply: 'Here is a simple way to look at it.',
  });

  assert.equal(state.messages.length, 2);
  assert.equal(state.messages[0].status, undefined);
  assert.equal(state.messages[1].by, 'nemo');
  assert.equal(state.messages[1].text, 'Here is a simple way to look at it.');
  assert.equal(state.conversationId, 'conv-1');
  assert.equal(state.thinking, false);
  assert.equal(state.error, '');
});

test('a failed send preserves the message for retry and clears it on the next send', () => {
  let state = chatReducer(initialChatState, { type: 'send-started', text: 'Help me save' });
  state = chatReducer(state, { type: 'send-failed', error: 'Rate limited' });

  assert.equal(state.thinking, false);
  assert.equal(state.messages[0].status, 'failed');
  assert.equal(state.lastFailedText, 'Help me save');
  assert.equal(state.error, 'Rate limited');

  state = chatReducer(state, { type: 'send-started', text: 'Help me save' });

  assert.equal(state.messages.length, 1);
  assert.equal(state.messages[0].status, 'sending');
  assert.equal(state.lastFailedText, null);
  assert.equal(state.error, '');
});

test('history loading maps API roles to local roles and hydrates the conversation', () => {
  const loading = chatReducer(initialChatState, { type: 'history-started' });
  assert.equal(loading.historyLoading, true);

  const messages = messagesFromApi([
    { id: 'm1', role: 'user', content: 'Question', createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'm2', role: 'assistant', content: 'Answer', createdAt: '2026-01-01T00:01:00.000Z' },
  ]);
  assert.deepEqual(
    messages.map((message) => message.by),
    ['you', 'nemo'],
  );

  const loaded: ChatState = chatReducer(loading, {
    type: 'history-loaded',
    conversationId: 'conv-9',
    messages,
  });

  assert.equal(loaded.conversationId, 'conv-9');
  assert.equal(loaded.messages.length, 2);
  assert.equal(loaded.hydrated, true);
  assert.equal(loaded.historyLoading, false);
  assert.equal(loaded.thinking, false);
});

test('creating a new conversation clears the active thread without losing the list', () => {
  const loaded = chatReducer(initialChatState, {
    type: 'conversations-loaded',
    items: [{ id: 'conv-1', title: 'Budget', lastMessageAt: '2026-01-01T00:00:00.000Z' }],
  });
  const threaded = chatReducer(loaded, {
    type: 'history-loaded',
    conversationId: 'conv-1',
    messages: [{ by: 'you', text: 'Hello' }],
  });

  const fresh = chatReducer(threaded, { type: 'new-conversation' });

  assert.equal(fresh.conversationId, null);
  assert.equal(fresh.messages.length, 0);
  assert.equal(fresh.hydrated, true);
  assert.equal(fresh.conversations.length, 1);
  assert.deepEqual(chatReducer(fresh, { type: 'reset' }), initialChatState);
});

test('friendlyChatError gives safe copy for rate limits, timeouts and network failures', () => {
  const rateLimited = friendlyChatError({ status: 429, message: 'provider-detail-must-not-leak' });
  assert.match(rateLimited, /wait a moment/i);
  assert.equal(rateLimited.includes('provider-detail'), false);

  assert.match(friendlyChatError({ kind: 'network', message: 'fetch failed' }), /connection/i);
  assert.match(friendlyChatError({ kind: 'timeout', message: 'aborted' }), /too long/i);
  assert.equal(
    friendlyChatError({ status: 502, message: 'Internal server error.' }),
    'Internal server error.',
  );
  assert.equal(friendlyChatError(null), 'Something went wrong. Please try again.');
});
