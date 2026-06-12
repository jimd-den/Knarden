import type { ColorTokens, MoodName } from './tokens';

/**
 * A mood is data, not code: adding forest/clay/ocean later is a new
 * entry here. Passage text colors are chosen to hold WCAG AA contrast
 * against bg and surface.
 */
const light: ColorTokens = {
  bg: '#FAFAF7',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  textPrimary: '#23211E',
  textSecondary: '#6B6862',
  accent: '#3F7C4C',
  onAccent: '#FFFFFF',
  questionState: '#8A5A2B',
  recallState: '#565B8C',
  reviewState: '#2F6F6A',
  success: '#3E7C4F',
  warning: '#A3622A',
  outline: '#E7E4DC',
};

const dark: ColorTokens = {
  bg: '#14161A',
  surface: '#1C2026',
  surfaceElevated: '#242A32',
  textPrimary: '#ECEAE4',
  textSecondary: '#9A9C9F',
  accent: '#74B383',
  onAccent: '#10241A',
  questionState: '#D9A05B',
  recallState: '#9DA3D4',
  reviewState: '#6FBDB4',
  success: '#74B383',
  warning: '#D9915B',
  outline: '#2C323B',
};

const parchment: ColorTokens = {
  bg: '#F6F1E7',
  surface: '#FDFAF3',
  surfaceElevated: '#FFFFFF',
  textPrimary: '#2E2A24',
  textSecondary: '#6E675C',
  accent: '#4E7A4F',
  onAccent: '#FFFFFF',
  questionState: '#8A5A2B',
  recallState: '#5B5E8A',
  reviewState: '#2F6F6A',
  success: '#3E7C4F',
  warning: '#A3622A',
  outline: '#E2D9C7',
};

const midnight: ColorTokens = {
  bg: '#11151C',
  surface: '#181E27',
  surfaceElevated: '#202835',
  textPrimary: '#E9E5DC',
  textSecondary: '#9AA1A8',
  accent: '#7FB58A',
  onAccent: '#0F2417',
  questionState: '#D9A05B',
  recallState: '#9DA3D4',
  reviewState: '#6FBDB4',
  success: '#7FB58A',
  warning: '#D9915B',
  outline: '#2A3340',
};

export const palettes: Record<MoodName, ColorTokens> = {
  light,
  dark,
  parchment,
  midnight,
};

export const darkMoods: ReadonlySet<MoodName> = new Set(['dark', 'midnight']);
