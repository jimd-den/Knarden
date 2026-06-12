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

describe('secureSettings model support', () => {
  beforeEach(() => {
    mockStore.clear();
  });

  it('defaults to default model when unset', async () => {
    const defaultModel = await secureSettings.getModel();
    expect(defaultModel).toBe('default');
  });

  it('can set and retrieve a specific model ID', async () => {
    await secureSettings.setModel('google/gemini-2.5-flash:free');
    expect(await secureSettings.getModel()).toBe('google/gemini-2.5-flash:free');

    await secureSettings.setModel('deepseek/deepseek-r1:free');
    expect(await secureSettings.getModel()).toBe('deepseek/deepseek-r1:free');
  });
});
