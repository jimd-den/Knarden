import { makeOpenRouterAiPorts } from '../openrouter/adapters';

const mockCompleteJson = jest.fn();
jest.mock('../openrouter/client', () => ({
  defaultModels: {
    goalPlanner: 'anthropic/claude-sonnet-4.5',
    passageTutor: 'anthropic/claude-haiku-4.5',
    questionEngine: 'anthropic/claude-haiku-4.5',
    recallEvaluator: 'anthropic/claude-haiku-4.5',
  },
  modelProfiles: {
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
  },
  makeOpenRouterClient: jest.fn(() => ({
    completeJson: mockCompleteJson,
  })),
}));

describe('model profile routing in OpenRouter adapters', () => {
  beforeEach(() => {
    mockCompleteJson.mockReset();
  });

  it('uses default anthropic models when profile is anthropic or undefined', async () => {
    const ports = makeOpenRouterAiPorts('test-key', 'anthropic');
    mockCompleteJson.mockResolvedValue({ outcomeStatement: 'test', miniGoals: [] });

    await ports.goalPlanner.planGoal('test goal');

    expect(mockCompleteJson).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'anthropic/claude-3.5-sonnet',
      })
    );
  });

  it('routes to deepseek models when profile is deepseek', async () => {
    const ports = makeOpenRouterAiPorts('test-key', 'deepseek');
    mockCompleteJson.mockResolvedValue({ outcomeStatement: 'test', miniGoals: [] });

    await ports.goalPlanner.planGoal('test goal');

    expect(mockCompleteJson).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'deepseek/deepseek-r1',
      })
    );
  });

  it('routes to gemini models when profile is gemini', async () => {
    const ports = makeOpenRouterAiPorts('test-key', 'gemini');
    mockCompleteJson.mockResolvedValue({ outcomeStatement: 'test', miniGoals: [] });

    await ports.goalPlanner.planGoal('test goal');

    expect(mockCompleteJson).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'google/gemini-2.5-pro',
      })
    );
  });
});
