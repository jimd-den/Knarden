
// Mock expo-router BEFORE importing settings to prevent standard-navigation ES module issues
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  })),
  useLocalSearchParams: jest.fn(() => ({})),
}));

import SettingsScreen from '../settings';

// Minimal mock for dependencies so the screen doesn't throw at import/render
jest.mock('@/composition/ServicesProvider', () => ({
  useServices: jest.fn(() => ({
    settings: {
      getAdapterMode: jest.fn(async () => 'openrouter'),
      getOpenRouterKey: jest.fn(async () => 'fake-key'),
      setAdapterMode: jest.fn(async () => {}),
      setOpenRouterKey: jest.fn(async () => {}),
      getModel: jest.fn(async () => 'default'),
      setModel: jest.fn(async () => {}),
    },
    fetchModels: jest.fn(async () => [
      { id: 'google/gemini-2.5-flash:free', name: 'Gemini Flash', isFree: true },
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', isFree: false },
    ]),
    devClock: {
      getOffsetDays: jest.fn(() => 0),
      setOffsetDays: jest.fn(() => {}),
    },
  })),
  useSetAiPorts: jest.fn(() => jest.fn()),
}));

jest.mock('@/presentation/theme/ThemeProvider', () => ({
  useTheme: jest.fn(() => ({
    spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
    radius: { full: 9999 },
    colors: {
      accent: 'blue',
      outline: 'gray',
      surface: 'white',
      textPrimary: 'black',
      textSecondary: 'gray',
    },
  })),
}));

jest.mock('@/presentation/state/preferences.store', () => ({
  usePreferences: jest.fn(() => ({
    mood: 'system',
    motion: 'soft',
    setMood: jest.fn(),
    setMotion: jest.fn(),
  })),
}));

describe('SettingsScreen', () => {
  it('defines the settings screen layout', () => {
    expect(SettingsScreen).toBeDefined();
  });
});
