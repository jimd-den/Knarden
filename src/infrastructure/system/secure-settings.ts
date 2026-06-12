import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import type { AdapterMode, ModelProfile, SettingsPort } from '../../application/ports/system';

const KEY_OPENROUTER = 'garden.openrouter.key';
const KEY_ADAPTER_MODE = 'garden.adapter.mode';
const KEY_MODEL_PROFILE = 'garden.model.profile';

// SecureStore has no web implementation; kv-store is the web fallback
// (acceptable: web is an incidental target in this slice).
const isWeb = Platform.OS === 'web';

async function getValue(key: string): Promise<string | null> {
  if (isWeb) return Storage.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function setValue(key: string, value: string | null): Promise<void> {
  if (isWeb) {
    if (value === null) await Storage.removeItem(key);
    else await Storage.setItem(key, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}

export const secureSettings: SettingsPort = {
  getOpenRouterKey: () => getValue(KEY_OPENROUTER),
  setOpenRouterKey: (key) => setValue(KEY_OPENROUTER, key),
  async getAdapterMode(): Promise<AdapterMode> {
    const mode = await getValue(KEY_ADAPTER_MODE);
    return mode === 'openrouter' ? 'openrouter' : 'mock';
  },
  setAdapterMode: (mode) => setValue(KEY_ADAPTER_MODE, mode),
  async getModelProfile(): Promise<ModelProfile> {
    const val = await getValue(KEY_MODEL_PROFILE);
    if (val === 'deepseek' || val === 'gemini') return val;
    return 'anthropic';
  },
  setModelProfile: (profile) => setValue(KEY_MODEL_PROFILE, profile),
};
