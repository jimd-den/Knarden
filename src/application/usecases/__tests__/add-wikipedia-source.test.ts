/**
 * Tests for the addWikipediaSource use case.
 *
 * Business context: When a user selects a Wikipedia article from the discovery
 * flow, the system must:
 * 1. Fetch the page as clean plain text via the MediaWiki API.
 * 2. Ingest it as a 'wikipedia' kind source with correct CC BY-SA attribution.
 * 3. Persist the canonical Wikipedia page URL alongside the source.
 * 4. Navigate the user into the passage reader.
 *
 * We follow red/green TDD: these tests are written against the interface before
 * the implementation exists and must fail until the use case is created.
 *
 * Pattern: these are pure unit tests using in-memory fakes. No network calls.
 * The use case is a thin orchestrator (no design pattern needed — KISS applies).
 */

import type { MediaWikiPort } from '../../../domain/ports/mediawiki';
import type { Source } from '../../../domain/entities/source';
import type { GoalId } from '../../../domain/values/ids';
import { makeAddWikipediaSource } from '../add-wikipedia-source';

// --- Fakes -------------------------------------------------------------------

const now = new Date('2026-06-12T00:00:00Z');
const clock = { now: () => now };

function sequentialIds() {
  let n = 0;
  return { newId: () => `id-${++n}` };
}

function fakeSourceRepo() {
  const sources = new Map<string, Source>();
  return {
    sources,
    createWithContent: async (source: Source, _sections: unknown[], _passages: unknown[]) => {
      sources.set(source.id, source);
    },
    getById: async (id: string) => sources.get(id) ?? null,
    listByGoal: async (goalId: GoalId) =>
      [...sources.values()].filter((s) => s.goalId === goalId),
    appendSection: async () => {},
    updateUserNotes: async () => {},
  };
}

function fakeMediaWiki(plainText: string): MediaWikiPort {
  return {
    search: async () => [],
    getCategoriesAndLinks: async () => ({ categories: [], links: [] }),
    getCategoryMembers: async () => [],
    getPageText: async () => '',
    getPageSections: async () => [{ title: 'Overview', text: plainText }],
    getPagePlainText: async () => plainText,
  };
}

// --- Tests -------------------------------------------------------------------

describe('addWikipediaSource', () => {
  it('ingests the page as a wikipedia kind source with CC BY-SA attribution', async () => {
    const repo = fakeSourceRepo();
    const mediawiki = fakeMediaWiki(
      'Photosynthesis is the process by which plants convert light into energy.',
    );

    const addWikipediaSource = makeAddWikipediaSource({
      mediawiki,
      sourceRepo: repo,
      ids: sequentialIds(),
      clock,
    });

    const source = await addWikipediaSource({
      goalId: 'g1' as GoalId,
      title: 'Photosynthesis',
    });

    expect(source.kind).toBe('wikipedia');
    expect(source.attribution).toContain('CC BY-SA');
    expect(source.wikipediaUrl).toBe('https://en.wikipedia.org/wiki/Photosynthesis');
  });

  it('persists the source in the repository', async () => {
    const repo = fakeSourceRepo();
    const mediawiki = fakeMediaWiki('Some content.');

    const addWikipediaSource = makeAddWikipediaSource({
      mediawiki,
      sourceRepo: repo,
      ids: sequentialIds(),
      clock,
    });

    const source = await addWikipediaSource({
      goalId: 'g1' as GoalId,
      title: 'Test Page',
    });

    expect(repo.sources.has(source.id)).toBe(true);
  });

  it('encodes page titles with spaces in the wikipedia URL', async () => {
    const repo = fakeSourceRepo();
    const mediawiki = fakeMediaWiki('Machine learning is a type of AI.');

    const addWikipediaSource = makeAddWikipediaSource({
      mediawiki,
      sourceRepo: repo,
      ids: sequentialIds(),
      clock,
    });

    const source = await addWikipediaSource({
      goalId: 'g1' as GoalId,
      title: 'Machine learning',
    });

    // Wikipedia canonical URLs use underscores (not spaces) in the path segment
    expect(source.wikipediaUrl).toBe('https://en.wikipedia.org/wiki/Machine_learning');
  });

  it('throws when the fetched page has no readable sentences', async () => {
    const repo = fakeSourceRepo();
    const mediawiki = fakeMediaWiki('   ');

    const addWikipediaSource = makeAddWikipediaSource({
      mediawiki,
      sourceRepo: repo,
      ids: sequentialIds(),
      clock,
    });

    await expect(
      addWikipediaSource({ goalId: 'g1' as GoalId, title: 'Empty' }),
    ).rejects.toThrow('no readable sentences');
  });

  it('uses the title (trimmed) as the source title', async () => {
    const repo = fakeSourceRepo();
    const mediawiki = fakeMediaWiki('The first sentence. The second sentence.');

    const addWikipediaSource = makeAddWikipediaSource({
      mediawiki,
      sourceRepo: repo,
      ids: sequentialIds(),
      clock,
    });

    const source = await addWikipediaSource({
      goalId: 'g1' as GoalId,
      title: '  Quantum mechanics  ',
    });

    expect(source.title).toBe('Quantum mechanics');
  });
});
