import * as SecureStore from 'expo-secure-store';

// The only module allowed to import expo-secure-store directly. Separate from
// storage.ts (AsyncStorage, unencrypted) because a session token is sensitive
// and everything else we persist (e.g. the onboarding flag) is not.
const TOKEN_KEY = 'auth.token';

// A private copy of the stored token, so peekToken can answer during render.
// undefined until the first read; never leaves this module except through
// peekToken.
let memoryToken: string | null | undefined;

export async function getToken(): Promise<string | null> {
  if (memoryToken !== undefined) return memoryToken;
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  // A setToken or clearToken that finished during the read wins.
  if (memoryToken === undefined) memoryToken = token;
  return memoryToken;
}

// For apiClient's image sources only, which are built during render. Null
// before the first read; AuthStore.restore reads the token at startup.
export function peekToken(): string | null {
  return memoryToken ?? null;
}

export async function setToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
  memoryToken = token;
}

// The copy is dropped first, so a failed delete still signs out in memory.
export async function clearToken(): Promise<void> {
  memoryToken = null;
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
