import * as SecureStore from 'expo-secure-store';

// The only module allowed to import expo-secure-store directly. Separate from
// storage.ts (AsyncStorage, unencrypted) because a session token is sensitive
// and everything else we persist (e.g. the onboarding flag) is not.
const TOKEN_KEY = 'auth.token';

export function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export function setToken(token: string): Promise<void> {
  return SecureStore.setItemAsync(TOKEN_KEY, token);
}

export function clearToken(): Promise<void> {
  return SecureStore.deleteItemAsync(TOKEN_KEY);
}
