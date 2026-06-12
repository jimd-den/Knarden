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
  getPageText(title: string): Promise<string>;
}
