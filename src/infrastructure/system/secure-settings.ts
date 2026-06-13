import * as SecureStore from 'expo-secure-store';
import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

import type { AdapterMode, SettingsPort } from '../../application/ports/system';
import {
  goalPlannerPrompt,
  passageTutorPrompt,
  questionEnginePrompt,
  recallEvaluatorPrompt,
  promptUnderstandingPrompt,
} from '../ai/prompts/templates';

const KEY_OPENROUTER = 'garden.openrouter.key';
const KEY_ADAPTER_MODE = 'garden.adapter.mode';
const KEY_MODEL = 'garden.model.id';
const KEY_RESEARCH_MODEL = 'garden.research.model.id';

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
  async getModel(): Promise<string> {
    const val = await getValue(KEY_MODEL);
    return val ?? 'default';
  },
  setModel: (model) => setValue(KEY_MODEL, model),
  async getResearchModel(): Promise<string> {
    const val = await getValue(KEY_RESEARCH_MODEL);
    return val ?? '';
  },
  setResearchModel: (model) => setValue(KEY_RESEARCH_MODEL, model),
  async getCustomPrompt(key: string, defaultValue: string): Promise<string> {
    const val = await getValue(`garden.prompt.${key}`);
    return val ?? defaultValue;
  },
  setCustomPrompt: (key, value) => setValue(`garden.prompt.${key}`, value),
  getDefaultPrompt(key: string): string {
    switch (key) {
      case 'goalPlanner':
        return goalPlannerPrompt.system;
      case 'reframe_simplify':
        return passageTutorPrompt.system('simplify');
      case 'reframe_analogize':
        return passageTutorPrompt.system('analogize');
      case 'reframe_unpackJargon':
        return passageTutorPrompt.system('unpackJargon');
      case 'reframe_connectToGoal':
        return passageTutorPrompt.system('connectToGoal');
      case 'questionEngine':
        return questionEnginePrompt.system;
      case 'recallEvaluator':
        return recallEvaluatorPrompt.system;
      case 'promptUnderstanding':
        return promptUnderstandingPrompt.system;
      default:
        return '';
    }
  },
};
