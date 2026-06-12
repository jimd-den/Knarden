import { useReducedMotion } from 'react-native-reanimated';

import { usePreferences } from '../state/preferences.store';
import { motionPresets, type MotionLevel, type MotionSpec } from './motion';

/**
 * Resolves the effective motion spec: OS reduced-motion always wins
 * over the user's chosen level (design doc: motion safety rules).
 */
export function useMotion(): { level: MotionLevel; spec: MotionSpec } {
  const reduced = useReducedMotion();
  const chosen = usePreferences((s) => s.motion);
  const level: MotionLevel = reduced ? 'off' : chosen;
  return { level, spec: motionPresets[level] };
}
