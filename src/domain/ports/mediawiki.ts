/**
 * MediaWiki API Port
 *
 * Business Context:
 * Defines the contract for fetching information from Wikipedia. This includes
 * searching for pages, retrieving category memberships, fetching outgoing links
 * and categories for graph expansion, and retrieving clean section/plain text
 * for reading.
 *
 * Placed in the domain/ports layer so that both the domain services (like graph
 * expansion) and application use cases can depend on this interface without
 * violating Clean Architecture dependency rules (outer layers depend on inner).
 */

export interface MediaWikiPage {
  title: string;
  pageid: number;
}

export interface MediaWikiPageDetails {
  categories: string[];
  links: string[];
}

export interface MediaWikiPort {
  search(query: string): Promise<MediaWikiPage[]>;
  getCategoriesAndLinks(title: string): Promise<MediaWikiPageDetails>;
  getCategoryMembers(category: string): Promise<string[]>;
  
  /** Returns page sections with clean paragraph text, preserving headings. */
  getPageSections(title: string): Promise<Array<{ title: string; text: string }>>;
  
  /** Returns raw wikitext for the given page title. */
  getPageText(title: string): Promise<string>;
  
  /**
   * Returns clean plain text for the given page title by asking the Wikipedia
   * API to render the page (action=parse, prop=plaintext).
   */
  getPagePlainText(title: string): Promise<string>;
}
