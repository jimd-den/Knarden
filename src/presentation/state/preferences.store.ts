import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { MotionLevel } from '../theme/motion';
import type { MoodSetting } from '../theme/tokens';

interface PreferencesState {
  mood: MoodSetting;
  motion: MotionLevel;
  setMood: (mood: MoodSetting) => void;
  setMotion: (motion: MotionLevel) => void;
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      mood: 'system',
      motion: 'soft',
      setMood: (mood) => set({ mood }),
      setMotion: (motion) => set({ motion }),
    }),
    {
      name: 'garden-preferences',
      storage: createJSONStorage(() => Storage),
    },
  ),
);
