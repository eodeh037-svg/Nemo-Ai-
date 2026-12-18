import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AuthSession } from './api';

export type StoredTokens = {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
};

const ACCESS_TOKEN_KEY = 'nemo.accessToken';
const REFRESH_TOKEN_KEY = 'nemo.refreshToken';
const EXPIRES_AT_KEY = 'nemo.accessTokenExpiresAt';

// SecureStore is not implemented on web. Web sessions stay in memory and are
// intentionally lost on reload; no AsyncStorage or persisted Zustand state is used.
let webTokens: StoredTokens | null = null;

export const secureTokenStorageAvailable = Platform.OS !== 'web';

export async function saveTokens(session: AuthSession): Promise<void> {
  const tokens: StoredTokens = {
    accessToken: session.accessToken,
    refreshToken: session.refreshToken,
    expiresAt: Date.now() + session.expiresIn * 1000,
  };

  if (Platform.OS === 'web') {
    webTokens = tokens;
    return;
  }

  try {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
      SecureStore.setItemAsync(EXPIRES_AT_KEY, String(tokens.expiresAt)),
    ]);
  } catch {
    throw new Error('Unable to save your session securely. Please try again.');
  }
}

export async function readTokens(): Promise<StoredTokens | null> {
  if (Platform.OS === 'web') return webTokens;

  try {
    const [accessToken, refreshToken, expiresAt] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.getItemAsync(EXPIRES_AT_KEY),
    ]);

    if (!accessToken || !refreshToken) return null;

    const parsedExpiry = Number(expiresAt);
    return {
      accessToken,
      refreshToken,
      expiresAt: Number.isFinite(parsedExpiry) ? parsedExpiry : 0,
    };
  } catch {
    return null;
  }
}

export async function clearTokens(): Promise<void> {
  webTokens = null;
  if (Platform.OS === 'web') return;

  try {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.deleteItemAsync(EXPIRES_AT_KEY),
    ]);
  } catch {
    // Clearing in-memory state still ends the current session.
  }
}
