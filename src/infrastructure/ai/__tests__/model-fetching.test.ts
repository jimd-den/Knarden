import { mockModelProvider } from '../mock/model-provider.adapter';
import { makeOpenRouterClient } from '../openrouter/client';

/**
 * Literate Documentation:
 * This test file validates the integration with OpenRouter's public model listing endpoint.
 * It ensures that the app retrieves available models, classifies them into free/paid tiers
 * based on prompt and completion pricing, and sorts them with free models first.
 * Decoupled clean architecture principles require that the infrastructure adapters map
 * raw network data into application-friendly models, ensuring deterministic sorting.
 */

describe('OpenRouter Client Model Fetching', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('fetches models successfully and sorts free ones first', async () => {
    // Arrange: Mock the fetch global to return a successful list of models.
    const mockModelsResponse = {
      data: [
        {
          id: 'anthropic/claude-3.5-sonnet',
          name: 'Claude 3.5 Sonnet',
          pricing: { prompt: '0.000003', completion: '0.000015' }
        },
        {
          id: 'google/gemini-2.0-flash-lite:free',
          name: 'Gemini 2.0 Flash Lite (free)',
          pricing: { prompt: '0', completion: '0' }
        },
        {
          id: 'deepseek/deepseek-r1:free',
          name: 'DeepSeek R1 (free)',
          pricing: { prompt: 0, completion: 0 }
        },
        {
          id: 'meta-llama/llama-3-8b',
          name: 'Llama 3 8B',
          pricing: { prompt: '0.000001', completion: '0.000001' }
        }
      ]
    };

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockModelsResponse,
    });
    global.fetch = mockFetch as any;

    const client = makeOpenRouterClient('test-api-key');

    // Act: Call fetchModels.
    const models = await client.fetchModels();

    // Assert: Verify the fetch parameters.
    expect(mockFetch).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/models',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer test-api-key',
        }),
      })
    );

    // Assert: Check sorting (free first, then alphabetical by name).
    // Free models are: DeepSeek R1 (free), Gemini 2.0 Flash Lite (free)
    // Non-free: Claude 3.5 Sonnet, Llama 3 8B
    // Sorted Free: DeepSeek R1 (free) -> Gemini 2.0 Flash Lite (free)
    // Sorted Non-free: Claude 3.5 Sonnet -> Llama 3 8B
    expect(models).toEqual([
      { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 (free)', isFree: true },
      { id: 'google/gemini-2.0-flash-lite:free', name: 'Gemini 2.0 Flash Lite (free)', isFree: true },
      { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', isFree: false },
      { id: 'meta-llama/llama-3-8b', name: 'Llama 3 8B', isFree: false },
    ]);
  });

  it('omits Authorization header when api key is not set', async () => {
    const mockModelsResponse = { data: [] };
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockModelsResponse,
    });
    global.fetch = mockFetch as any;

    const client = makeOpenRouterClient('');
    await client.fetchModels();

    expect(mockFetch).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/models',
      expect.not.objectContaining({
        headers: expect.objectContaining({
          Authorization: expect.any(String),
        }),
      })
    );
  });

  it('throws an error if the network request fails', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error'));

    const client = makeOpenRouterClient('test-key');
    await expect(client.fetchModels()).rejects.toThrow('Network error');
  });
});

describe('Mock Model Provider', () => {
  it('returns a predefined set of models with free ones first', async () => {
    const models = await mockModelProvider.fetchModels();
    expect(models.length).toBeGreaterThan(0);
    // Ensure sorting: free models first
    expect(models[0].isFree).toBe(true);
    expect(models.some(m => !m.isFree)).toBe(true);
  });
});
