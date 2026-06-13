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

/**
 * Named HTML entities that appear routinely in Wikipedia prose. Numeric
 * entities (&#8211; / &#x2013;) are decoded generically; this map only needs
 * the named forms.
 */
const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  thinsp: ' ',
  ensp: ' ',
  emsp: ' ',
  shy: '',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  middot: '·',
  bull: '•',
  deg: '°',
  plusmn: '±',
  times: '×',
  divide: '÷',
  minus: '−',
  prime: '′',
  Prime: '″',
  laquo: '«',
  raquo: '»',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
};

/**
 * Decodes numeric (decimal and hex) and common named HTML entities so the
 * reader never sees raw forms like "&#160;" or "&ndash;". A single
 * left-to-right pass per form; replacements are not rescanned, so escaped
 * sequences like "&amp;lt;" correctly become "&lt;" rather than "<".
 */
function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) =>
      String.fromCodePoint(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_m, dec: string) =>
      String.fromCodePoint(parseInt(dec, 10)),
    )
    .replace(/&([a-zA-Z]+);/g, (m, name: string) => NAMED_ENTITIES[name] ?? m);
}

/**
 * Converts Wikipedia's parsed article HTML into clean reading text.
 *
 * Order matters: elements whose *content* must never reach the reader
 * (TemplateStyles CSS, scripts, math TeX annotations, reference markers,
 * figures, infobox/navbox tables) are removed wholesale BEFORE generic tag
 * stripping — otherwise their inner text (e.g. ".mw-parser-output .infobox
 * {...}" CSS rules) survives as garbage in the article body.
 */
function htmlToPlainText(html: string): string {
  let working = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    // MathML annotations hold the raw TeX source ("{\displaystyle E=mc^2}").
    .replace(/<annotation[^>]*>[\s\S]*?<\/annotation>/gi, ' ')
    // Citation markers like [1] — noise inside reading text.
    .replace(/<sup[^>]*class="[^"]*reference[^"]*"[^>]*>[\s\S]*?<\/sup>/gi, ' ')
    // Images and their captions are not part of the prose flow.
    .replace(/<figure[\s\S]*?<\/figure>/gi, ' ');

  // Tables (infoboxes, navboxes, data tables) are layout, not prose. Remove
  // innermost-first so nested tables don't leave orphaned cell text behind.
  for (;;) {
    const next = working.replace(
      /<table[^>]*>(?:(?!<table[^>]*>)[\s\S])*?<\/table>/gi,
      ' ',
    );
    if (next === working) break;
    working = next;
  }

  const cleaned = working
    .replace(
      /<h([1-6])[^>]*>(.*?)<\/h\1>/gi,
      (_m: string, _level: string, heading: string) =>
        `\n\nSECTION:${(heading || '').replace(/<[^>]+>/g, ' ').trim()}\n`,
    )
    .replace(/<p[^>]*>(.*?)<\/p>/gis, (_m: string, p: string) => `\n${p}\n`)
    .replace(
      /<li[^>]*>(.*?)<\/li>/gis,
      (_m: string, li: string) => `\n• ${li.replace(/<[^>]+>/g, ' ').trim()}\n`,
    )
    .replace(/<[^>]+>/g, ' ');

  return decodeHtmlEntities(cleaned)
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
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
        // Run title-biased and fulltext searches in parallel. Title matches
        // surface the exact article for a concept name; fulltext fills gaps
        // where the concept has no exact-title article. Limiting to namespace 0
        // keeps out Talk, User, and other non-article pages.
        const [titleData, fullData] = await Promise.all([
          apiGet({
            action: 'query',
            list: 'search',
            srsearch: `intitle:${query}`,
            srnamespace: '0',
            srlimit: '5',
          }),
          apiGet({
            action: 'query',
            list: 'search',
            srsearch: query,
            srnamespace: '0',
            srlimit: '8',
          }),
        ]);

        const toPages = (raw: any[]): MediaWikiPage[] =>
          raw.map((item: any) => ({
            title: item.title || '',
            pageid: Number(item.pageid) || 0,
          }));

        const titleResults = toPages(titleData.query?.search ?? []);
        const fullResults = toPages(fullData.query?.search ?? []);

        // Merge: title-biased results first (they usually name the right article),
        // then unique fulltext additions for coverage.
        const seen = new Set<number>();
        const merged: MediaWikiPage[] = [];
        for (const r of [...titleResults, ...fullResults]) {
          if (r.pageid && !seen.has(r.pageid)) {
            seen.add(r.pageid);
            merged.push(r);
          }
        }

        logTelemetry(funcName, args, merged);
        return merged;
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

        const plainText = htmlToPlainText(html);

        const sections = plainText
          .split(/\n\nSECTION:/)
          .map((chunk: string) => chunk.trim())
          .filter(Boolean)
          .map((chunk: string, index: number) => {
            const [heading, ...rest] = chunk.split('\n');
            const text = rest.join('\n').replace(/^\s*•\s*/gm, '• ').trim();
            return {
              title: (heading || '').trim() || tocSections[index]?.line || `Section ${index + 1}`,
              text,
            };
          })
          .filter((section: { title: string; text: string }) => section.text.length > 0);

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

    async getPagePlainText(title: string): Promise<string> {
      const funcName = 'mediawiki.getPagePlainText';
      const args = { title };
      try {
        const data = await apiGet({
          action: 'parse',
          page: title,
          prop: 'text',
          disabletoc: '1',
          disableeditsection: '1',
        });
        const html = data.parse?.text?.['*'] ?? '';
        const plainText = htmlToPlainText(html).replace(/\n\nSECTION:/g, '\n\n');
        logTelemetry(funcName, args, { textLength: plainText.length });
        return plainText;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },
  };
}
