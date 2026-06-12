import type { ZodType } from 'zod';

const BASE_URL = 'https://openrouter.ai/api/v1/chat/completions';

/** Per-task default models: strong reasoning where structure is built, small where text is reshaped. */
export const defaultModels = {
  goalPlanner: 'anthropic/claude-sonnet-4.5',
  passageTutor: 'anthropic/claude-haiku-4.5',
  questionEngine: 'anthropic/claude-haiku-4.5',
  recallEvaluator: 'anthropic/claude-haiku-4.5',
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
}

interface ChatResponse {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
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
  };
}
