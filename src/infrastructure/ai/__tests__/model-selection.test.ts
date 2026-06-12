import { makeOpenRouterAiPorts } from '../openrouter/adapters';

const mockCompleteJson = jest.fn();
jest.mock('../openrouter/client', () => ({
  defaultModels: {
    goalPlanner: 'anthropic/claude-sonnet-4.5',
    passageTutor: 'anthropic/claude-haiku-4.5',
    questionEngine: 'anthropic/claude-haiku-4.5',
    recallEvaluator: 'anthropic/claude-haiku-4.5',
  },
  makeOpenRouterClient: jest.fn(() => ({
    completeJson: mockCompleteJson,
  })),
}));

describe('OpenRouter adapter model overrides', () => {
  beforeEach(() => {
    mockCompleteJson.mockReset();
  });

  it('uses default models when model is default or undefined', async () => {
    const ports = makeOpenRouterAiPorts('test-key', 'default');
    mockCompleteJson.mockResolvedValue({ outcomeStatement: 'test', miniGoals: [] });

    await ports.goalPlanner.planGoal('test goal');

    expect(mockCompleteJson).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'anthropic/claude-sonnet-4.5',
      })
    );
  });

  it('overrides all ports with the selected custom model', async () => {
    const ports = makeOpenRouterAiPorts('test-key', 'google/gemini-2.5-flash:free');
    mockCompleteJson.mockResolvedValue({ outcomeStatement: 'test', miniGoals: [] });

    await ports.goalPlanner.planGoal('test goal');

    expect(mockCompleteJson).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'google/gemini-2.5-flash:free',
      })
    );
  });

  it('uses custom prompts from settings when provided', async () => {
    const mockGetCustomPrompt = jest.fn(async (key, fallback) => 'Custom system prompt for ' + key);
    const mockSettings = {
      getCustomPrompt: mockGetCustomPrompt,
    } as any;

    const ports = makeOpenRouterAiPorts('test-key', 'default', mockSettings);
    mockCompleteJson.mockResolvedValue({ outcomeStatement: 'test', miniGoals: [] });

    await ports.goalPlanner.planGoal('test goal');

    expect(mockGetCustomPrompt).toHaveBeenCalledWith('goalPlanner', expect.any(String));
    expect(mockCompleteJson).toHaveBeenCalledWith(
      expect.objectContaining({
        system: 'Custom system prompt for goalPlanner',
      })
    );
  });
});
