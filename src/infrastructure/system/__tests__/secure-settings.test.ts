import { secureSettings } from '../secure-settings';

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

describe('secureSettings custom prompt support', () => {
  beforeEach(() => {
    mockStore.clear();
  });

  it('returns default prompt when custom prompt is unset', async () => {
    const val = await secureSettings.getCustomPrompt('goalPlanner', 'default template');
    expect(val).toBe('default template');
  });

  it('can set, retrieve, and delete a custom prompt override', async () => {
    await secureSettings.setCustomPrompt('goalPlanner', 'custom template');
    expect(await secureSettings.getCustomPrompt('goalPlanner', 'default template')).toBe('custom template');

    await secureSettings.setCustomPrompt('goalPlanner', null);
    expect(await secureSettings.getCustomPrompt('goalPlanner', 'default template')).toBe('default template');
  });

  it('returns default prompt templates by key', () => {
    const val = secureSettings.getDefaultPrompt('goalPlanner');
    expect(val).toContain('You are a learning coach');
  });
});
