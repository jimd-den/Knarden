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
  /**
   * The model used for web-grounded syllabus research (Round 1 deliberation).
   * Returns empty string when not configured; the adapter falls back to the
   * regular model and skips web search in that case.
   */
  getResearchModel(): Promise<string>;
  setResearchModel(model: string | null): Promise<void>;
  getCustomPrompt(key: string, defaultValue: string): Promise<string>;
  setCustomPrompt(key: string, value: string | null): Promise<void>;
  getDefaultPrompt(key: string): string;
}
