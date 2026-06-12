import type { ModelInfo, ModelProviderPort } from '../../../application/ports/ai';

/**
 * Literate Documentation:
 * This is a deterministic mock implementation of the ModelProviderPort.
 * In clean architecture, mock adapters allow the presentation and application layers
 * to run offline and under test without making real HTTP network connections.
 * It simulates an OpenRouter models endpoint by returning a static list of the most common
 * free and paid models, sorted with free models first.
 */

function logTelemetry(funcName: string, args: Record<string, any>, result?: any) {
  const timestamp = new Date().toISOString();
  console.log(
    `[${timestamp}] [Telemetry] ${funcName} succeeded. Args: ${JSON.stringify(args)}. Result: ${JSON.stringify(result)}`
  );
}

export const mockModelProvider: ModelProviderPort = {
  async fetchModels(apiKey?: string | null): Promise<ModelInfo[]> {
    const funcName = 'mockModelProvider.fetchModels';
    const args = { hasApiKey: !!apiKey };

    const models: ModelInfo[] = [
      { id: 'google/gemini-2.5-flash:free', name: 'Gemini 2.5 Flash (free)', isFree: true },
      { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 (free)', isFree: true },
      { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B (free)', isFree: true },
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', isFree: false },
      { id: 'google/gemini-2.5-pro', name: 'Gemini 2.5 Pro', isFree: false },
      { id: 'deepseek/deepseek-chat', name: 'DeepSeek V3', isFree: false },
    ];

    logTelemetry(funcName, args, { count: models.length });
    return models;
  },
};
