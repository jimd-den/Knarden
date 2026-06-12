export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  newId(): string;
}

export type AdapterMode = 'mock' | 'openrouter';

export interface SettingsPort {
  getOpenRouterKey(): Promise<string | null>;
  setOpenRouterKey(key: string | null): Promise<void>;
  getAdapterMode(): Promise<AdapterMode>;
  setAdapterMode(mode: AdapterMode): Promise<void>;
  getModel(): Promise<string>;
  setModel(model: string): Promise<void>;
  getCustomPrompt(key: string, defaultValue: string): Promise<string>;
  setCustomPrompt(key: string, value: string | null): Promise<void>;
  getDefaultPrompt(key: string): string;
}
