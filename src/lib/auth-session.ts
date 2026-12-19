import { ApiRequestError, api, type AuthSession } from './api';
import { clearTokens, readTokens, saveTokens } from './secure-token-storage';

const REFRESH_SKEW_MS = 30_000;

let refreshInFlight: Promise<AuthSession | null> | null = null;

export class SessionExpiredError extends Error {
  constructor() {
    super('Your session expired. Please sign in again.');
    this.name = 'SessionExpiredError';
  }
}

/**
 * Rotates the refresh token once, even when several requests fail at the same
 * time. A failed rotation removes every stored token.
 */
export function refreshSession(): Promise<AuthSession | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const stored = await readTokens();
    if (!stored?.refreshToken) {
      await clearTokens();
      return null;
    }

    try {
      const session = await api.refresh(stored.refreshToken);
      await saveTokens(session);
      return session;
    } catch {
      // A sign-in may have replaced the tokens while this refresh was failing;
      // only clear them if they are still the ones we tried to rotate.
      const current = await readTokens();
      if (current?.refreshToken === stored.refreshToken) await clearTokens();
      return null;
    }
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export async function getValidAccessToken(): Promise<string> {
  const stored = await readTokens();
  if (!stored?.accessToken) throw new SessionExpiredError();

  if (stored.expiresAt - REFRESH_SKEW_MS > Date.now()) return stored.accessToken;

  const session = await refreshSession();
  if (!session) throw new SessionExpiredError();
  return session.accessToken;
}

export async function authenticatedRequest<T>(request: (accessToken: string) => Promise<T>): Promise<T> {
  const accessToken = await getValidAccessToken();

  try {
    return await request(accessToken);
  } catch (error) {
    if (!(error instanceof ApiRequestError) || error.status !== 401) throw error;

    const session = await refreshSession();
    if (!session) throw new SessionExpiredError();
    return request(session.accessToken);
  }
}
