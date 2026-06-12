import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { usePreferences } from '../state/preferences.store';
import { darkMoods, palettes } from './palettes';
import { radius, spacing, type MoodName, type Theme } from './tokens';

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const moodSetting = usePreferences((s) => s.mood);

  const theme = useMemo<Theme>(() => {
    const mood: MoodName =
      moodSetting === 'system'
        ? systemScheme === 'dark'
          ? 'midnight'
          : 'parchment'
        : moodSetting;
    return {
      mood,
      isDark: darkMoods.has(mood),
      colors: palettes[mood],
      spacing,
      radius,
    };
  }, [moodSetting, systemScheme]);

  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme must be used inside ThemeProvider');
  return theme;
}
