export type AuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AuthSession = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export const PAY_FREQUENCIES = [
  'weekly',
  'biweekly',
  'twice_monthly',
  'monthly',
  'irregular',
] as const;

export type PayFrequency = (typeof PAY_FREQUENCIES)[number];

export type FinancialProfile = {
  id: string;
  userId: string;
  monthlyIncome: number;
  currency: string;
  payFrequency: PayFrequency;
  monthlyFixedExpenses: number;
  monthlyVariableExpenses: number;
  monthlySavingsTarget: number;
  financialGoals: string[];
  financialChallenges: string[];
  onboardingCompleted: boolean;
  onboardingStep: number;
  createdAt?: string;
  updatedAt?: string;
};

export type FinancialProfileInput = Partial<
  Pick<
    FinancialProfile,
    | 'monthlyIncome'
    | 'currency'
    | 'payFrequency'
    | 'monthlyFixedExpenses'
    | 'monthlyVariableExpenses'
    | 'monthlySavingsTarget'
    | 'financialGoals'
    | 'financialChallenges'
    | 'onboardingStep'
  >
>;

export type FinancialProfileCompleteInput = FinancialProfileInput & {
  monthlyIncome: number;
  currency: string;
  payFrequency: PayFrequency;
};

export type ChatConversation = {
  id: string;
  userId: string;
  title: string;
  lastMessageAt: string;
  createdAt?: string;
  updatedAt?: string;
};

export type ChatMessageRecord = {
  id: string;
  conversationId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt?: string;
  updatedAt?: string;
};

export type ChatConversationsPage = {
  items: ChatConversation[];
  page: number;
  limit: number;
  hasMore: boolean;
};

export type ChatConversationDetail = {
  conversation: ChatConversation;
  messages: ChatMessageRecord[];
  hasMore: boolean;
};

export type ChatSendResult = {
  conversation: ChatConversation;
  message: ChatMessageRecord;
};

export type ChatSendInput = {
  conversationId?: string;
  message: string;
};

type ApiEnvelope<T> = {
  success?: boolean;
  message?: string;
  data?: T;
};

export type ApiErrorKind = 'config' | 'http' | 'network' | 'timeout' | 'parse';

export class ApiRequestError extends Error {
  readonly status?: number;
  readonly kind: ApiErrorKind;

  constructor(message: string, options: { status?: number; kind?: ApiErrorKind } = {}) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = options.status;
    this.kind = options.kind ?? 'http';
  }
}

// Expo statically inlines EXPO_PUBLIC_API_URL at build time. There is deliberately
// no in-app fallback: a physical device must not silently target its own localhost.
const configuredBaseUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
export const API_BASE_URL = configuredBaseUrl ? configuredBaseUrl.replace(/\/+$/, '') : '';

const assertConfiguredBaseUrl = () => {
  if (!API_BASE_URL) {
    throw new ApiRequestError('API URL is not configured. Set EXPO_PUBLIC_API_URL and restart Expo.', {
      kind: 'config',
    });
  }

  try {
    const url = new URL(API_BASE_URL);
    if (url.protocol === 'http:' || url.protocol === 'https:') return;
  } catch {
    // Reported below as a configuration error.
  }

  throw new ApiRequestError('EXPO_PUBLIC_API_URL must be a valid http(s) URL.', { kind: 'config' });
};

const DEFAULT_TIMEOUT_MS = 15_000;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
};

const requestJson = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  assertConfiguredBaseUrl();

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.token) headers.Authorization = `Bearer ${options.token}`;

  try {
    const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });

    const text = await response.text();
    let payload: unknown = null;

    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        throw new ApiRequestError('The server returned an invalid response.', {
          status: response.status,
          kind: 'parse',
        });
      }
    }

    if (!response.ok) {
      const message =
        payload && typeof payload === 'object' && 'message' in payload && typeof payload.message === 'string'
          ? payload.message
          : `Request failed (${response.status}).`;
      throw new ApiRequestError(message, { status: response.status, kind: 'http' });
    }

    if (payload === null) {
      throw new ApiRequestError('The server returned an empty response.', {
        status: response.status,
        kind: 'parse',
      });
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiRequestError) throw error;
    if (controller.signal.aborted) {
      throw new ApiRequestError('The server took too long to respond. Please try again.', { kind: 'timeout' });
    }
    throw new ApiRequestError('Unable to reach the server. Check your connection and API URL.', {
      kind: 'network',
    });
  } finally {
    clearTimeout(timer);
  }
};

const unwrapData = <T>(envelope: ApiEnvelope<T>): T => {
  if (envelope.data === undefined) {
    throw new ApiRequestError('Unexpected response from the server.', { kind: 'parse' });
  }
  return envelope.data;
};

export const api = {
  register: async (input: RegisterInput): Promise<AuthSession> => {
    const response = await requestJson<ApiEnvelope<AuthSession>>('/api/auth/register', {
      method: 'POST',
      body: input,
    });
    return unwrapData(response);
  },

  login: async (input: LoginInput): Promise<AuthSession> => {
    const response = await requestJson<ApiEnvelope<AuthSession>>('/api/auth/login', {
      method: 'POST',
      body: input,
    });
    return unwrapData(response);
  },

  refresh: async (refreshToken: string): Promise<AuthSession> => {
    const response = await requestJson<ApiEnvelope<AuthSession>>('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });
    return unwrapData(response);
  },

  logout: async (refreshToken: string): Promise<void> => {
    await requestJson<ApiEnvelope<unknown>>('/api/auth/logout', {
      method: 'POST',
      body: { refreshToken },
    });
  },

  me: async (accessToken: string): Promise<AuthUser> => {
    const response = await requestJson<ApiEnvelope<{ user: AuthUser }>>('/api/auth/me', {
      method: 'GET',
      token: accessToken,
    });
    const data = unwrapData(response);
    if (!data.user) {
      throw new ApiRequestError('Unexpected response from the server.', { kind: 'parse' });
    }
    return data.user;
  },

  financialProfile: {
    get: async (accessToken: string): Promise<FinancialProfile | null> => {
      const response = await requestJson<ApiEnvelope<{ profile: FinancialProfile | null }>>(
        '/api/financial-profile',
        { method: 'GET', token: accessToken },
      );
      return unwrapData(response).profile ?? null;
    },

    save: async (accessToken: string, input: FinancialProfileInput): Promise<FinancialProfile> => {
      const response = await requestJson<ApiEnvelope<{ profile: FinancialProfile }>>(
        '/api/financial-profile',
        { method: 'PUT', token: accessToken, body: input },
      );
      return unwrapData(response).profile;
    },

    complete: async (
      accessToken: string,
      input: FinancialProfileCompleteInput,
    ): Promise<FinancialProfile> => {
      const response = await requestJson<ApiEnvelope<{ profile: FinancialProfile }>>(
        '/api/financial-profile/complete',
        { method: 'POST', token: accessToken, body: input },
      );
      return unwrapData(response).profile;
    },
  },

  financeData: {
    listTransactions: async (accessToken: string, page = 1, limit = 20) => {
      const response = await requestJson<ApiEnvelope<{
        items: any[];
        total: number;
        page: number;
        limit: number;
        hasMore: boolean;
      }>>('/api/finance-data/transactions', {
        method: 'GET',
        token: accessToken,
        timeoutMs: 15_000,
      });
      return unwrapData(response);
    },

    createTransaction: async (accessToken: string, input: {
      name: string;
      category: string;
      amount: number;
      date: string;
    }) => {
      const response = await requestJson<ApiEnvelope<{
        id: string;
        name: string;
        category: string;
        amount: number;
        date: string;
      }>>('/api/finance-data/transactions', {
        method: 'POST',
        token: accessToken,
        body: input,
        timeoutMs: 15_000,
      });
      return unwrapData(response);
    },

    listGoals: async (accessToken: string) => {
      const response = await requestJson<ApiEnvelope<{
        goals: any[];
      }>>('/api/finance-data/goals', {
        method: 'GET',
        token: accessToken,
      });
      return unwrapData(response);
    },

    createGoal: async (accessToken: string, input: {
      name: string;
      target: number;
      saved?: number;
      targetDate: string;
    }) => {
      const response = await requestJson<ApiEnvelope<{
        id: string;
        name: string;
        target: number;
        saved: number;
        targetDate: string;
      }>>('/api/finance-data/goals', {
        method: 'POST',
        token: accessToken,
        body: input,
      });
      return unwrapData(response);
    },

    deleteGoal: async (accessToken: string, goalId: string) => {
      await requestJson<ApiEnvelope<unknown>>(
        `/api/finance-data/goals/${encodeURIComponent(goalId)}`,
        { method: 'DELETE', token: accessToken },
      );
    },

    addGoalSavings: async (accessToken: string, goalId: string, amount: number) => {
      const response = await requestJson<ApiEnvelope<{
        id: string;
        name: string;
        target: number;
        saved: number;
      }>>(`/api/finance-data/goals/${goalId}/savings`, {
        method: 'POST',
        token: accessToken,
        body: { amount },
      });
      return unwrapData(response);
    },

    replaceBudgets: async (accessToken: string, limits: { category: string; limit: number }[]) => {
      const response = await requestJson<ApiEnvelope<{
        limits: { category: string; limit: number }[];
      }>>('/api/finance-data/budgets', {
        method: 'POST',
        token: accessToken,
        body: { limits },
      });
      return unwrapData(response);
    },

    listBudgets: async (accessToken: string) => {
      const response = await requestJson<ApiEnvelope<{
        budgets: Record<string, number>;
      }>>('/api/finance-data/budgets', {
        method: 'GET',
        token: accessToken,
      });
      return unwrapData(response);
    },
  },

  chat: {
    send: async (accessToken: string, input: ChatSendInput): Promise<ChatSendResult> => {
      const response = await requestJson<ApiEnvelope<ChatSendResult>>('/api/chat', {
        method: 'POST',
        token: accessToken,
        body: input,
        // The server allows the Groq call up to 20s by default.
        timeoutMs: 30_000,
      });
      return unwrapData(response);
    },

    conversations: async (
      accessToken: string,
      query: { page?: number; limit?: number } = {},
    ): Promise<ChatConversationsPage> => {
      const params: string[] = [];
      if (query.page !== undefined) params.push(`page=${encodeURIComponent(String(query.page))}`);
      if (query.limit !== undefined) params.push(`limit=${encodeURIComponent(String(query.limit))}`);
      const suffix = params.length ? `?${params.join('&')}` : '';

      const response = await requestJson<ApiEnvelope<ChatConversationsPage>>(
        `/api/chat/conversations${suffix}`,
        { method: 'GET', token: accessToken },
      );
      return unwrapData(response);
    },

    conversation: async (
      accessToken: string,
      conversationId: string,
      query: { limit?: number; before?: string } = {},
    ): Promise<ChatConversationDetail> => {
      const params: string[] = [];
      if (query.limit !== undefined) params.push(`limit=${encodeURIComponent(String(query.limit))}`);
      if (query.before !== undefined) params.push(`before=${encodeURIComponent(query.before)}`);
      const suffix = params.length ? `?${params.join('&')}` : '';

      const response = await requestJson<ApiEnvelope<ChatConversationDetail>>(
        `/api/chat/conversations/${encodeURIComponent(conversationId)}${suffix}`,
        { method: 'GET', token: accessToken },
      );
      return unwrapData(response);
    },

    deleteConversation: async (accessToken: string, conversationId: string): Promise<{ id: string }> => {
      const response = await requestJson<ApiEnvelope<{ id: string }>>(
        `/api/chat/conversations/${encodeURIComponent(conversationId)}`,
        { method: 'DELETE', token: accessToken },
      );
      return unwrapData(response);
    },
  },
};

export const apiErrorMessage = (error: unknown): string => {
  if (error instanceof ApiRequestError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return 'Something went wrong. Please try again.';
};
