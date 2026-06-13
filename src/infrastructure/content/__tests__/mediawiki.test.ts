import { makeMediaWikiClient } from '../mediawiki';

/**
 * Literate Documentation:
 * This test suite validates the MediaWiki client adapter against Wikipedia API payloads.
 * Decoupled clean architecture requires the content adapter to translate JSON responses
 * from the MediaWiki API into type-safe domain entities defined by MediaWikiPage and MediaWikiPageDetails.
 * We mock global.fetch to ensure no real network traffic is triggered during tests.
 */

describe('MediaWiki Wikipedia API Adapter', () => {
  let originalFetch: typeof global.fetch;

  beforeEach(() => {
    originalFetch = global.fetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('performs searches and maps result items', async () => {
    const mockSearchResponse = {
      query: {
        search: [
          { title: 'Computer science', pageid: 6157 },
          { title: 'Software engineering', pageid: 29244 }
        ]
      }
    };

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockSearchResponse,
    });
    global.fetch = mockFetch as any;

    const client = makeMediaWikiClient();
    const results = await client.search('computer science');

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('action=query'),
      expect.any(Object)
    );
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('list=search'),
      expect.any(Object)
    );
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('srsearch=computer%20science'),
      expect.any(Object)
    );

    expect(results).toEqual([
      { title: 'Computer science', pageid: 6157 },
      { title: 'Software engineering', pageid: 29244 }
    ]);
  });

  it('sends a user-agent and accept header on API requests', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ query: { search: [] } }),
    });
    global.fetch = mockFetch as any;

    const client = makeMediaWikiClient();
    await client.search('computer science');

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('action=query'),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          'User-Agent': expect.stringContaining('Knarden'),
          Accept: 'application/json',
        }),
      })
    );
  });

  it('retrieves categories and links for a page', async () => {
    const mockQueryResponse = {
      query: {
        pages: {
          '6157': {
            pageid: 6157,
            title: 'Computer science',
            categories: [
              { ns: 14, title: 'Category:Academic disciplines' },
              { ns: 14, title: 'Category:Formal sciences' }
            ],
            links: [
              { ns: 0, title: 'Algorithm' },
              { ns: 0, title: 'Computation' }
            ]
          }
        }
      }
    };

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockQueryResponse,
    });
    global.fetch = mockFetch as any;

    const client = makeMediaWikiClient();
    const details = await client.getCategoriesAndLinks('Computer science');

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('prop=categories%7Clinks'),
      expect.any(Object)
    );
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('titles=Computer%20science'),
      expect.any(Object)
    );

    // Verify categories are cleaned (i.e. 'Category:' prefix stripped)
    expect(details.categories).toEqual(['Academic disciplines', 'Formal sciences']);
    expect(details.links).toEqual(['Algorithm', 'Computation']);
  });

  it('lists members of a category', async () => {
    const mockCategoryResponse = {
      query: {
        categorymembers: [
          { pageid: 1, title: 'Sorting algorithm' },
          { pageid: 2, title: 'Search algorithm' }
        ]
      }
    };

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockCategoryResponse,
    });
    global.fetch = mockFetch as any;

    const client = makeMediaWikiClient();
    // Verify it handles category name with or without the Category: prefix
    const members = await client.getCategoryMembers('Algorithms');

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('cmtitle=Category%3AAlgorithms'),
      expect.any(Object)
    );
    expect(members).toEqual(['Sorting algorithm', 'Search algorithm']);
  });

  it('strips non-prose elements (CSS, tables, math TeX, citations) from page sections', async () => {
    const html = `
      <div class="mw-parser-output">
        <style data-mw-deduplicate="TemplateStyles:r123">.mw-parser-output .infobox{border:1px solid #a2a9b1;font-size:88%}</style>
        <table class="infobox"><tbody><tr><th>Born</th><td>1912<table><tr><td>nested</td></tr></table></td></tr></tbody></table>
        <p>Alan Turing was a mathematician<sup class="reference" id="cite_ref-1"><a href="#cite_note-1">[1]</a></sup> and computer scientist.</p>
        <p>The formula <span class="mwe-math-element"><math><semantics><annotation encoding="application/x-tex">{\\displaystyle E=mc^{2}}</annotation></semantics></math></span> is famous.</p>
        <h2><span class="mw-headline">Legacy</span></h2>
        <p>His legacy endures&#8230; from 1912&#x2013;1954 &ndash; and beyond.</p>
      </div>`;

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ parse: { title: 'Alan Turing', text: { '*': html } } }),
    });
    global.fetch = mockFetch as any;

    const client = makeMediaWikiClient();
    const sections = await client.getPageSections('Alan Turing');
    const allText = sections.map((s) => `${s.title}\n${s.text}`).join('\n');

    // Prose survives.
    expect(allText).toContain('Alan Turing was a mathematician');
    expect(allText).toContain('His legacy endures');

    // CSS rule bodies, table contents, TeX source, and citation markers do not.
    expect(allText).not.toContain('.infobox');
    expect(allText).not.toContain('border:1px');
    expect(allText).not.toContain('Born');
    expect(allText).not.toContain('nested');
    expect(allText).not.toContain('displaystyle');
    expect(allText).not.toContain('[1]');
    expect(allText).not.toContain('{');

    // HTML entities are decoded, numeric and named alike.
    expect(allText).toContain('endures…');
    expect(allText).toContain('1912–1954');
    expect(allText).toContain('– and beyond');
  });

  it('fetches page raw text/wikitext', async () => {
    const mockParseResponse = {
      parse: {
        title: 'Computer science',
        wikitext: {
          '*': 'Computer science is the study of computation.'
        }
      }
    };

    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockParseResponse,
    });
    global.fetch = mockFetch as any;

    const client = makeMediaWikiClient();
    const text = await client.getPageText('Computer science');

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('action=parse'),
      expect.any(Object)
    );
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('prop=wikitext'),
      expect.any(Object)
    );
    expect(text).toBe('Computer science is the study of computation.');
  });
});
