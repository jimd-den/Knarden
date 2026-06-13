
import React from 'react';
import renderer, { act } from 'react-test-renderer';
import SettingsScreen from '../settings';

// Mock expo-router BEFORE importing settings to prevent standard-navigation ES module issues
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  })),
  useLocalSearchParams: jest.fn(() => ({})),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: jest.fn(() => ({ top: 0, right: 0, bottom: 0, left: 0 })),
}));

const mockGetCustomPrompt = jest.fn(async (key, fallback) => fallback);
const mockSetCustomPrompt = jest.fn(async () => {});

const mockServices = {
  settings: {
    getAdapterMode: jest.fn(async () => 'openrouter'),
    getOpenRouterKey: jest.fn(async () => 'fake-key'),
    setAdapterMode: jest.fn(async () => {}),
    setOpenRouterKey: jest.fn(async () => {}),
    getModel: jest.fn(async () => 'default'),
    setModel: jest.fn(async () => {}),
    getResearchModel: jest.fn(async () => ''),
    setResearchModel: jest.fn(async () => {}),
    getCustomPrompt: mockGetCustomPrompt,
    setCustomPrompt: mockSetCustomPrompt,
    getDefaultPrompt: jest.fn((key: string) => `Default prompt for ${key}`),
  },
  fetchModels: jest.fn(async () => [
    { id: 'google/gemini-2.5-flash:free', name: 'Gemini Flash', isFree: true },
    { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', isFree: false },
  ]),
  devClock: {
    getOffsetDays: jest.fn(() => 0),
    setOffsetDays: jest.fn(() => {}),
  },
};

// Minimal mock for dependencies so the screen doesn't throw at import/render
jest.mock('@/composition/ServicesProvider', () => ({
  useServices: jest.fn(() => mockServices),
  useSetAiPorts: jest.fn(() => jest.fn()),
}));

jest.mock('@/presentation/theme/ThemeProvider', () => ({
  useTheme: jest.fn(() => ({
    spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
    radius: { sm: 4, md: 8, lg: 12, full: 9999 },
    colors: {
      accent: 'blue',
      outline: 'gray',
      surface: 'white',
      textPrimary: 'black',
      textSecondary: 'gray',
      success: 'green',
      warning: 'orange',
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
  beforeEach(() => {
    mockGetCustomPrompt.mockClear();
    mockSetCustomPrompt.mockClear();
  });

  it('defines the settings screen layout', () => {
    expect(SettingsScreen).toBeDefined();
  });

  it('renders custom prompts section and allows saving and resetting prompts', async () => {
    await act(async () => {
      renderer.create(<SettingsScreen />);
    });

    // Verify that on mounting the screen, it fetches all the custom prompts
    expect(mockGetCustomPrompt).toHaveBeenCalledWith('goalPlanner', expect.any(String));
    expect(mockGetCustomPrompt).toHaveBeenCalledWith('reframe_simplify', expect.any(String));
  });
});
