export type LocalChatMessage = {
  id?: string;
  by: 'you' | 'nemo';
  text: string;
  status?: 'sending' | 'failed';
  createdAt?: string;
};

export type ChatConversationSummary = {
  id: string;
  title: string;
  lastMessageAt: string;
};

export type ChatState = {
  messages: LocalChatMessage[];
  conversationId: string | null;
  conversations: ChatConversationSummary[];
  thinking: boolean;
  hydrated: boolean;
  historyLoading: boolean;
  conversationsLoading: boolean;
  error: string;
  lastFailedText: string | null;
};

export const initialChatState: ChatState = {
  messages: [],
  conversationId: null,
  conversations: [],
  thinking: false,
  hydrated: false,
  historyLoading: false,
  conversationsLoading: false,
  error: '',
  lastFailedText: null,
};

export type ChatAction =
  | { type: 'send-started'; text: string }
  | { type: 'send-succeeded'; conversationId: string; reply: string }
  | { type: 'send-failed'; error: string }
  | { type: 'history-started' }
  | { type: 'history-loaded'; conversationId: string; messages: LocalChatMessage[] }
  | { type: 'conversations-started' }
  | { type: 'conversations-loaded'; items: ChatConversationSummary[] }
  | { type: 'load-failed'; error: string }
  | { type: 'hydrated' }
  | { type: 'new-conversation' }
  | { type: 'clear-error' }
  | { type: 'reset' };

const dropFailedMessages = (messages: LocalChatMessage[]): LocalChatMessage[] =>
  messages.filter((message) => message.status !== 'failed');

const finalizePendingMessage = (messages: LocalChatMessage[]): LocalChatMessage[] => {
  let finalized = false;
  return [...messages].reverse().map((message) => {
    if (!finalized && message.status === 'sending') {
      finalized = true;
      const { status: _status, ...rest } = message;
      return rest;
    }
    return message;
  }).reverse();
};

const markPendingAsFailed = (
  messages: LocalChatMessage[],
): { messages: LocalChatMessage[]; failedText: string | null } => {
  let marked = false;
  let failedText: string | null = null;
  const updated = [...messages].reverse().map((message) => {
    if (!marked && message.status === 'sending') {
      marked = true;
      failedText = message.text;
      return { ...message, status: 'failed' as const };
    }
    return message;
  }).reverse();
  return { messages: updated, failedText };
};

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'send-started': {
      const text = action.text.trim();
      if (!text || state.thinking) return state;
      return {
        ...state,
        messages: [...dropFailedMessages(state.messages), { by: 'you', text, status: 'sending' }],
        thinking: true,
        error: '',
        lastFailedText: null,
      };
    }

    case 'send-succeeded':
      return {
        ...state,
        messages: [
          ...finalizePendingMessage(state.messages),
          { by: 'nemo', text: action.reply },
        ],
        conversationId: action.conversationId,
        thinking: false,
        hydrated: true,
        error: '',
        lastFailedText: null,
      };

    case 'send-failed': {
      const { messages, failedText } = markPendingAsFailed(state.messages);
      return {
        ...state,
        messages,
        thinking: false,
        error: action.error,
        lastFailedText: failedText ?? state.lastFailedText,
      };
    }

    case 'history-started':
      return { ...state, historyLoading: true, error: '' };

    case 'history-loaded':
      return {
        ...state,
        conversationId: action.conversationId,
        messages: action.messages,
        thinking: false,
        hydrated: true,
        historyLoading: false,
        error: '',
        lastFailedText: null,
      };

    case 'conversations-started':
      return { ...state, conversationsLoading: true, error: '' };

    case 'conversations-loaded':
      return { ...state, conversations: action.items, conversationsLoading: false };

    case 'load-failed':
      return {
        ...state,
        thinking: false,
        historyLoading: false,
        conversationsLoading: false,
        error: action.error,
      };

    case 'hydrated':
      return { ...state, hydrated: true, historyLoading: false };

    case 'new-conversation':
      return {
        ...state,
        messages: [],
        conversationId: null,
        thinking: false,
        hydrated: true,
        historyLoading: false,
        error: '',
        lastFailedText: null,
      };

    case 'clear-error':
      return { ...state, error: '', lastFailedText: null };

    case 'reset':
      return initialChatState;

    default:
      return state;
  }
}

type ApiMessageLike = {
  id?: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
};

export const messagesFromApi = (records: ApiMessageLike[]): LocalChatMessage[] =>
  records.map((record) => ({
    id: record.id,
    by: record.role === 'assistant' ? 'nemo' : 'you',
    text: record.content,
    createdAt: record.createdAt,
  }));

/**
 * Converts transport/auth errors into short, safe UI copy. Provider error
 * bodies never reach this function, so there is nothing sensitive to echo.
 */
export function friendlyChatError(error: unknown): string {
  const candidate = error as { status?: unknown; kind?: unknown; message?: unknown } | null;
  const message = candidate && typeof candidate.message === 'string' ? candidate.message : '';

  if (candidate?.status === 429) {
    return 'Nemo is handling a lot of requests. Please wait a moment and try again.';
  }
  if (candidate?.kind === 'timeout') {
    return 'Nemo took too long to respond. Please try again.';
  }
  if (candidate?.kind === 'network') {
    return 'Unable to reach Nemo. Check your connection and try again.';
  }
  return message || 'Something went wrong. Please try again.';
}
