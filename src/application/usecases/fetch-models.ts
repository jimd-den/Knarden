import type { ModelInfo, ModelProviderPort } from '../ports/ai';

/**
 * Literate Documentation:
 * This usecase coordinates the fetching of AI models from an injected provider.
 * Following Clean Architecture, the usecase layer contains application-specific logic,
 * decoupled from the details of the network protocol or database settings.
 * It exposes an interface that the presentation layer (UI) calls when querying models.
 */

function logTelemetry(funcName: string, args: Record<string, any>, result?: any, error?: any) {
  const timestamp = new Date().toISOString();
  if (error) {
    console.error(
      `[${timestamp}] [Telemetry] ${funcName} failed. Args: ${JSON.stringify(args)}. Error: ${error instanceof Error ? error.message : error}`
    );
  } else {
    console.log(
      `[${timestamp}] [Telemetry] ${funcName} succeeded. Args: ${JSON.stringify(args)}. Result: ${JSON.stringify(result)}`
    );
  }
}

export function makeFetchModels(deps: { modelProvider: ModelProviderPort }) {
  return async function fetchModels(apiKey?: string | null): Promise<ModelInfo[]> {
    const funcName = 'usecase.fetchModels';
    const args = { hasApiKey: !!apiKey };

    try {
      const models = await deps.modelProvider.fetchModels(apiKey);
      logTelemetry(funcName, args, { count: models.length });
      return models;
    } catch (err) {
      logTelemetry(funcName, args, undefined, err);
      throw err;
    }
  };
}
