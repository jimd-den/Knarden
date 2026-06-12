import type { MediaWikiPage, MediaWikiPageDetails, MediaWikiPort } from '../../domain/ports/mediawiki';

/**
 * Literate Documentation:
 * This is the Wikipedia API adapter implementing the MediaWikiPort.
 * Following Clean Architecture principles, this infrastructure driver interacts with external
 * Wikipedia services over HTTP, mapping raw API payloads to clean, domain-level entities.
 * We use standard URL parameter builders and the native fetch API for maximum dependency minimalism,
 * avoiding external SDK libraries.
 */

const WIKIPEDIA_API_URL = 'https://en.wikipedia.org/w/api.php';

/** Helper function implementing Clean Architecture rule 5 (Observability & Telemetry) */
function logTelemetry(funcName: string, args: Record<string, any>, result?: any, error?: any) {
  const timestamp = new Date().toISOString();
  if (error) {
    console.error(
      `[${timestamp}] [Telemetry] ${funcName} failed. Args: ${JSON.stringify(args)}. Error: ${error instanceof Error ? error.message : error}`
    );
  } else {
    const loggedResult = Array.isArray(result) ? { count: result.length } : result;
    console.log(
      `[${timestamp}] [Telemetry] ${funcName} succeeded. Args: ${JSON.stringify(args)}. Result: ${JSON.stringify(loggedResult)}`
    );
  }
}

export function makeMediaWikiClient(): MediaWikiPort {
  async function apiGet(params: Record<string, string>): Promise<any> {
    const searchParams = new URLSearchParams({
      format: 'json',
      origin: '*',
      ...params,
    });
    const url = `${WIKIPEDIA_API_URL}?${searchParams.toString().replace(/\+/g, '%20')}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'KnardenApp/1.0 (https://github.com/; contact: dev@example.com)',
      },
    });
    if (!res.ok) {
      throw new Error(`MediaWiki API returned status ${res.status}`);
    }
    return res.json();
  }

  return {
    async search(query: string): Promise<MediaWikiPage[]> {
      const funcName = 'mediawiki.search';
      const args = { query };
      try {
        const data = await apiGet({
          action: 'query',
          list: 'search',
          srsearch: query,
        });
        const rawResults = data.query?.search || [];
        const mapped: MediaWikiPage[] = rawResults.map((item: any) => ({
          title: item.title || '',
          pageid: Number(item.pageid) || 0,
        }));
        logTelemetry(funcName, args, mapped);
        return mapped;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },

    async getCategoriesAndLinks(title: string): Promise<MediaWikiPageDetails> {
      const funcName = 'mediawiki.getCategoriesAndLinks';
      const args = { title };
      try {
        const data = await apiGet({
          action: 'query',
          titles: title,
          prop: 'categories|links',
          pllimit: 'max',
          cllimit: 'max',
        });
        const pages = data.query?.pages || {};
        const pageId = Object.keys(pages)[0];
        const page = pageId ? pages[pageId] : null;

        const rawCategories = page?.categories || [];
        const rawLinks = page?.links || [];

        // Map and clean category names: strip the "Category:" prefix
        const categories: string[] = rawCategories
          .map((cat: any) => {
            const catTitle = cat.title || '';
            return catTitle.startsWith('Category:') ? catTitle.substring(9) : catTitle;
          })
          .filter(Boolean);

        const links: string[] = rawLinks
          .map((link: any) => link.title || '')
          .filter(Boolean);

        const result: MediaWikiPageDetails = { categories, links };
        logTelemetry(funcName, args, { categoriesCount: categories.length, linksCount: links.length });
        return result;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },

    async getCategoryMembers(category: string): Promise<string[]> {
      const funcName = 'mediawiki.getCategoryMembers';
      const args = { category };
      try {
        const cmtitle = category.startsWith('Category:') ? category : `Category:${category}`;
        const data = await apiGet({
          action: 'query',
          list: 'categorymembers',
          cmtitle,
          cmlimit: 'max',
        });
        const members = data.query?.categorymembers || [];
        const result: string[] = members.map((m: any) => m.title || '').filter(Boolean);
        logTelemetry(funcName, args, result);
        return result;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },

    async getPageText(title: string): Promise<string> {
      const funcName = 'mediawiki.getPageText';
      const args = { title };
      try {
        const data = await apiGet({
          action: 'parse',
          page: title,
          prop: 'wikitext',
        });
        const wikitext = data.parse?.wikitext?.['*'] || '';
        logTelemetry(funcName, args, { textLength: wikitext.length });
        return wikitext;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },
    async getPageSections(title: string): Promise<Array<{ title: string; text: string }>> {
      const funcName = 'mediawiki.getPageSections';
      const args = { title };
      try {
        const data = await apiGet({
          action: 'parse',
          page: title,
          prop: 'text|tocdata',
          disabletoc: '1',
          disableeditsection: '1',
        });

        const html = data.parse?.text?.['*'] ?? '';
        const tocSections = Array.isArray(data.parse?.tocdata?.sections) ? data.parse.tocdata.sections : [];

        const cleaned = html
          .replace(/<h([1-6])[^>]*>(.*?)<\/h\1>/gi, (_m, _level, heading) => `\n\nSECTION:${(heading || '').replace(/<[^>]+>/g, ' ').trim()}\n`)
          .replace(/<p[^>]*>(.*?)<\/p>/gis, (_m, p) => `\n${p}\n`)
          .replace(/<li[^>]*>(.*?)<\/li>/gis, (_m, li) => `\n• ${li.replace(/<[^>]+>/g, ' ').trim()}\n`)
          .replace(/<[^>]+>/g, ' ');

        const plainText = cleaned
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#039;/g, "'")
          .replace(/&nbsp;/g, ' ')
          .replace(/[ \t]{2,}/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

        const sections = plainText
          .split(/\n\nSECTION:/)
          .map((chunk) => chunk.trim())
          .filter(Boolean)
          .map((chunk, index) => {
            const [heading, ...rest] = chunk.split('\n');
            const text = rest.join('\n').replace(/^\s*•\s*/gm, '• ').trim();
            return {
              title: (heading || '').trim() || tocSections[index]?.line || `Section ${index + 1}`,
              text,
            };
          })
          .filter((section) => section.text.length > 0);

        if (sections.length === 0) {
          sections.push({ title: title.trim(), text: plainText });
        }

        logTelemetry(funcName, args, { sectionCount: sections.length, textLength: plainText.length });
        return sections;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },
  };
}
