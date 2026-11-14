import { expect, jest, test } from '@jest/globals';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

type SecureStoreModule = typeof import('expo-secure-store');
type SecureStorageModule = typeof import('./secureStorage');

// The token copy is module state, so each test loads a fresh module, with
// the secure-store mock that module sees.
function load() {
  let secureStore: SecureStoreModule | undefined;
  let storage: SecureStorageModule | undefined;
  jest.isolateModules(() => {
    secureStore = jest.requireMock<SecureStoreModule>('expo-secure-store');
    storage = jest.requireActual<SecureStorageModule>('./secureStorage');
  });
  if (!secureStore || !storage) throw new Error('secureStorage did not load');
  return { secureStore: jest.mocked(secureStore), storage };
}

test('peekToken is null until the first read, which it then holds without reading again', async () => {
  const { secureStore, storage } = load();
  secureStore.getItemAsync.mockResolvedValue('token-123');

  expect(storage.peekToken()).toBeNull();
  await expect(storage.getToken()).resolves.toBe('token-123');
  expect(storage.peekToken()).toBe('token-123');
  await expect(storage.getToken()).resolves.toBe('token-123');
  expect(secureStore.getItemAsync).toHaveBeenCalledTimes(1);
});

test('setToken stores the token and updates the copy', async () => {
  const { secureStore, storage } = load();
  secureStore.setItemAsync.mockResolvedValue();

  await storage.setToken('token-new');

  expect(secureStore.setItemAsync).toHaveBeenCalledWith('auth.token', 'token-new');
  expect(storage.peekToken()).toBe('token-new');
  await expect(storage.getToken()).resolves.toBe('token-new');
  expect(secureStore.getItemAsync).not.toHaveBeenCalled();
});

test('clearToken drops the copy on sign-out, even when the delete fails', async () => {
  const { secureStore, storage } = load();
  secureStore.setItemAsync.mockResolvedValue();
  secureStore.deleteItemAsync.mockRejectedValue(new Error('keystore unavailable'));
  await storage.setToken('token-123');

  await expect(storage.clearToken()).rejects.toThrow('keystore unavailable');

  expect(storage.peekToken()).toBeNull();
  await expect(storage.getToken()).resolves.toBeNull();
});

test('a sign-out during the first read wins over the token it read', async () => {
  const { secureStore, storage } = load();
  let finishRead: (token: string | null) => void = () => {};
  secureStore.getItemAsync.mockReturnValue(
    new Promise((resolve) => {
      finishRead = resolve;
    }),
  );
  secureStore.deleteItemAsync.mockResolvedValue();

  const read = storage.getToken();
  await storage.clearToken();
  finishRead('token-old');

  await expect(read).resolves.toBeNull();
  expect(storage.peekToken()).toBeNull();
});
