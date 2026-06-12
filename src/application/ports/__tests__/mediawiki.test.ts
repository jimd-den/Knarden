import type { MediaWikiPort } from '../mediawiki';

describe('MediaWikiPort', () => {
  it('defines the expected port interface structure', () => {
    const mockPort: MediaWikiPort = {
      search: async (query: string) => [{ title: 'Test', pageid: 123 }],
      getCategoriesAndLinks: async (title: string) => ({ categories: ['Category:Test'], links: ['Link1'] }),
      getCategoryMembers: async (category: string) => ['Member1'],
      getPageText: async (title: string) => 'Page content',
    };
    expect(mockPort.search).toBeDefined();
  });
});
