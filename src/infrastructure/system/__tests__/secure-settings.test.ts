const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

import { secureSettings } from '../secure-settings';

describe('secureSettings model profile support', () => {
  beforeEach(() => {
    mockStore.clear();
  });

  it('defaults to anthropic model profile when unset', async () => {
    const defaultProfile = await secureSettings.getModelProfile();
    expect(defaultProfile).toBe('anthropic');
  });

  it('can set and retrieve the model profile', async () => {
    await secureSettings.setModelProfile('deepseek');
    expect(await secureSettings.getModelProfile()).toBe('deepseek');

    await secureSettings.setModelProfile('gemini');
    expect(await secureSettings.getModelProfile()).toBe('gemini');
  });
});
