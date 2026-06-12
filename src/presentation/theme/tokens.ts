/**
 * Semantic design tokens. Components never reference raw colors —
 * only these names. Palettes (palettes.ts) supply the values.
 */
export interface ColorTokens {
  bg: string;
  surface: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
  onAccent: string;
  questionState: string;
  recallState: string;
  reviewState: string;
  success: string;
  warning: string;
  outline: string;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
  full: 999,
} as const;

export type MoodName = 'light' | 'dark' | 'parchment' | 'midnight';
export type MoodSetting = MoodName | 'system';

export interface Theme {
  mood: MoodName;
  isDark: boolean;
  colors: ColorTokens;
  spacing: typeof spacing;
  radius: typeof radius;
}
