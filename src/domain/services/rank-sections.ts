/**
 * Section Ranking Domain Service
 *
 * Business context:
 * Once an anchor article is chosen, the spec requires ranking the most
 * relevant SECTIONS inside that article before ranking any neighbour pages.
 * A learner studying "Backpropagation" for a goal about training neural
 * networks is better served by the article's "Algorithm" and "Derivation"
 * sections than by its "History" or "See also" sections.
 *
 * This service scores each section by how well its heading (and a snippet of
 * its text) reflects the learner's goal-context terms, drops boilerplate
 * sections (References, External links, …), and returns the top headings.
 *
 * Deterministic and pure: ranking source material is a validation/selection
 * step, and the product favours deterministic rules for those.
 *
 * Clean Architecture: Pure Domain Service. No I/O; sections arrive as input.
 */

export interface ArticleSection {
  title: string;
  text: string;
}

/** Boilerplate section headings that never count as study material. */
const BOILERPLATE_HEADINGS = new Set([
  'references',
  'external links',
  'further reading',
  'see also',
  'notes',
  'citations',
  'bibliography',
  'sources',
]);

/** Headings that are usually adjacent rather than core to the concept. */
const ADJACENT_HEADINGS = new Set(['history', 'etymology', 'gallery', 'in popular culture']);

export interface RankSectionsParams {
  sections: ArticleSection[];
  /** Lowercased goal-context terms used to score relevance. */
  contextTerms?: string[];
  /** Maximum headings to return. Defaults to 5. */
  maxSections?: number;
}

interface ScoredSection {
  title: string;
  score: number;
}

function countMatches(haystack: string, terms: string[]): number {
  const lower = haystack.toLowerCase();
  let matches = 0;
  for (const term of terms) {
    if (term && lower.includes(term)) matches++;
  }
  return matches;
}

/**
 * Returns the most goal-relevant section headings from an article, in
 * descending relevance. Boilerplate sections are excluded entirely; adjacent
 * sections (history, etymology) are demoted but not removed.
 */
export function rankSections(params: RankSectionsParams): string[] {
  const { sections, contextTerms = [], maxSections = 5 } = params;

  const scored: ScoredSection[] = [];

  sections.forEach((section, index) => {
    const headingKey = section.title.trim().toLowerCase();
    if (!headingKey) return;
    if (BOILERPLATE_HEADINGS.has(headingKey)) return;

    // Earlier sections in an article are usually more foundational; give a
    // gentle positional bias so order is stable when context signal is weak.
    let score = Math.max(0, sections.length - index) * 0.1;

    score += countMatches(section.title, contextTerms) * 3;
    // A short prefix of the body text catches relevant sections whose heading
    // is generic (e.g. "Overview").
    score += countMatches(section.text.slice(0, 400), contextTerms) * 1;

    if (ADJACENT_HEADINGS.has(headingKey)) score -= 2;

    scored.push({ title: section.title.trim(), score });
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, maxSections).map((s) => s.title);
}
