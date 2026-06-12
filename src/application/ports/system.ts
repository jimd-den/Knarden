export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  newId(): string;
}

export type AdapterMode = 'mock' | 'openrouter';

export type ModelProfile = 'anthropic' | 'deepseek' | 'gemini';

export interface SettingsPort {
  getOpenRouterKey(): Promise<string | null>;
  setOpenRouterKey(key: string | null): Promise<void>;
  getAdapterMode(): Promise<AdapterMode>;
  setAdapterMode(mode: AdapterMode): Promise<void>;
  getModelProfile(): Promise<ModelProfile>;
  setModelProfile(profile: ModelProfile): Promise<void>;
}
