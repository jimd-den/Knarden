import { makeFetchModels } from '../fetch-models';
import type { ModelProviderPort } from '../../ports/ai';

/**
 * Literate Documentation:
 * This file contains unit tests for the fetchModels usecase.
 * By decoupling the application logic (the usecase) from the concrete implementation
 * (the infrastructure fetcher), we ensure high testability and isolation.
 */

describe('fetchModels usecase', () => {
  it('calls fetchModels on the injected model provider with the provided API key', async () => {
    // Arrange
    const mockModels = [
      { id: 'google/gemini-2.5-flash:free', name: 'Gemini Flash', isFree: true },
    ];
    const mockProvider: ModelProviderPort = {
      fetchModels: jest.fn().mockResolvedValue(mockModels),
    };

    const fetchModels = makeFetchModels({ modelProvider: mockProvider });

    // Act
    const result = await fetchModels('some-api-key');

    // Assert
    expect(mockProvider.fetchModels).toHaveBeenCalledWith('some-api-key');
    expect(result).toEqual(mockModels);
  });
});
