import type { ZodType } from 'zod';

const BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';

/** Per-task default models: strong reasoning where structure is built, small where text is reshaped. */
export const defaultModels = {
  goalPlanner: 'anthropic/claude-sonnet-4.5',
  passageTutor: 'anthropic/claude-haiku-4.5',
  questionEngine: 'anthropic/claude-haiku-4.5',
  recallEvaluator: 'anthropic/claude-haiku-4.5',
  promptUnderstanding: 'anthropic/claude-haiku-4.5',
} as const;

export type ModelProfile = 'anthropic' | 'deepseek' | 'gemini';

export const modelProfiles: Record<ModelProfile, {
  goalPlanner: string;
  passageTutor: string;
  questionEngine: string;
  recallEvaluator: string;
}> = {
  anthropic: {
    goalPlanner: 'anthropic/claude-3.5-sonnet',
    passageTutor: 'anthropic/claude-3.5-haiku',
    questionEngine: 'anthropic/claude-3.5-haiku',
    recallEvaluator: 'anthropic/claude-3.5-haiku',
  },
  deepseek: {
    goalPlanner: 'deepseek/deepseek-r1',
    passageTutor: 'deepseek/deepseek-chat',
    questionEngine: 'deepseek/deepseek-chat',
    recallEvaluator: 'deepseek/deepseek-chat',
  },
  gemini: {
    goalPlanner: 'google/gemini-2.5-pro',
    passageTutor: 'google/gemini-2.0-flash-001',
    questionEngine: 'google/gemini-2.0-flash-001',
    recallEvaluator: 'google/gemini-2.0-flash-001',
  }
};

export class OpenRouterError extends Error {
  constructor(
    message: string,
    readonly retriable: boolean,
  ) {
    super(message);
    this.name = 'OpenRouterError';
  }
}

export interface OpenRouterClient {
  completeJson<T>(opts: {
    model: string;
    system: string;
    user: string;
    schema: ZodType<T>;
    temperature?: number;
  }): Promise<T>;
  fetchModels(): Promise<{ id: string; name: string; isFree: boolean }[]>;
}

interface ChatResponse {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
}

/** Helper for clean architecture rule 5 (Observability & Telemetry) */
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

export function makeOpenRouterClient(apiKey: string): OpenRouterClient {
  async function callOnce(opts: {
    model: string;
    system: string;
    user: string;
    temperature: number;
  }): Promise<string> {
    let res: Response;
    try {
      res = await fetch(BASE_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/garden-app',
          'X-Title': 'Garden',
        },
        body: JSON.stringify({
          model: opts.model,
          temperature: opts.temperature,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: opts.system },
            { role: 'user', content: opts.user },
          ],
        }),
      });
    } catch {
      throw new OpenRouterError(
        'Could not reach OpenRouter. Check your connection — your reading and notes are safe on this device.',
        true,
      );
    }

    if (res.status === 401 || res.status === 403) {
      throw new OpenRouterError('OpenRouter rejected the API key. Check it in Studio settings.', false);
    }
    if (!res.ok) {
      throw new OpenRouterError(`OpenRouter returned an error (${res.status}). Try again shortly.`, true);
    }

    const data = (await res.json()) as ChatResponse;
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      throw new OpenRouterError(data.error?.message ?? 'OpenRouter returned an empty response.', true);
    }
    return content;
  }

  return {
    async completeJson(opts) {
      const temperature = opts.temperature ?? 0.4;
      let lastError: unknown;
      for (let attempt = 0; attempt < 2; attempt++) {
        const content = await callOnce({
          model: opts.model,
          system:
            attempt === 0
              ? opts.system
              : `${opts.system}\n\nIMPORTANT: your previous reply was not valid JSON for this schema. Reply with ONLY the JSON object.`,
          user: opts.user,
          temperature,
        });
        try {
          // Models sometimes wrap JSON in code fences despite json mode.
          const stripped = content.replace(/^```(?:json)?\s*|\s*```$/g, '');
          return opts.schema.parse(JSON.parse(stripped));
        } catch (e) {
          lastError = e;
        }
      }
      throw new OpenRouterError(
        `The model's reply was not in the expected format. (${lastError instanceof Error ? lastError.message : 'parse error'})`,
        true,
      );
    },

    async fetchModels() {
      const funcName = 'fetchModels';
      const args = { hasApiKey: !!apiKey };
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      try {
        const res = await fetch('https://openrouter.ai/api/v1/models', {
          method: 'GET',
          headers,
        });

        if (!res.ok) {
          throw new Error(`OpenRouter returned an error status (${res.status})`);
        }

        const payload = await res.json() as {
          data?: {
            id: string;
            name?: string;
            pricing?: {
              prompt?: string | number;
              completion?: string | number;
            };
          }[];
        };

        const rawModels = payload.data || [];
        const models = rawModels.map((m) => {
          const promptPrice = m.pricing?.prompt;
          const completionPrice = m.pricing?.completion;
          
          // A model is free if prompt and completion price are strictly 0.
          const isFree =
            (promptPrice === '0' || Number(promptPrice) === 0) &&
            (completionPrice === '0' || Number(completionPrice) === 0);

          return {
            id: m.id,
            name: m.name || m.id,
            isFree,
          };
        });

        // Sort: free models first, then alphabetically by name.
        const sorted = models.sort((a, b) => {
          if (a.isFree && !b.isFree) return -1;
          if (!a.isFree && b.isFree) return 1;
          return a.name.localeCompare(b.name);
        });

        logTelemetry(funcName, args, { count: sorted.length });
        return sorted;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },
  };
}
