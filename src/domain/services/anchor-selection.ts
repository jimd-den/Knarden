/**
 * Anchor Article Selection Domain Service
 *
 * Business context:
 * Before any graph expansion happens, every topic / mini-goal must be pinned
 * to ONE best Wikipedia "anchor" article. The naive approach — trust the top
 * search result — drifts the syllabus into loosely related encyclopedic
 * neighbours (a search for "Photosynthesis" surfacing "History of botany").
 *
 * This service re-ranks the candidate pages by *learner-goal usefulness*, not
 * by encyclopedic centrality or search position:
 *
 *   1. An exact title match for the concept we searched for is the strongest
 *      signal it is the right article.
 *   2. Token overlap with the searched concept title rewards close matches.
 *   3. Goal-context term matches (goal title, outcome, mini-goal words) tie the
 *      choice back to what the learner actually wants.
 *   4. Off-target markers — "History of…", "List of…", "Timeline of…",
 *      disambiguation pages — are penalised heavily. These pages are often
 *      historically or topically *related* but are not the concept itself, so
 *      they must not win the anchor slot just because they ranked highly.
 *
 * The chosen anchor never blindly follows search order: ties are broken by
 * original position only after goal-usefulness scoring, so a clearly more
 * relevant lower-ranked result overtakes a higher-ranked off-target one.
 *
 * Rejected near-misses keep a short, user-readable reason — explainability is
 * a product requirement, and the research UI surfaces why a page was dropped.
 *
 * Clean Architecture: Pure Domain Service. No I/O; all inputs are parameters.
 */

// ---------------------------------------------------------------------------
// Scoring weights — small, transparent, debuggable (KISS).
// ---------------------------------------------------------------------------

const EXACT_TITLE_MATCH_BONUS = 12;
const TOKEN_OVERLAP_BONUS = 2;
const CONTEXT_TERM_BONUS = 3;
/** Heavy enough to sink an off-target page below any genuinely on-topic one. */
const OFF_TARGET_PENALTY = 10;

/**
 * Title prefixes that mark a page as historically/topically adjacent rather
 * than the concept itself. Matched case-insensitively as a leading phrase.
 */
const OFF_TARGET_PREFIXES = [
  'history of',
  'list of',
  'timeline of',
  'index of',
  'outline of',
  'glossary of',
  'bibliography of',
];

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

export interface AnchorCandidate {
  title: string;
  /** Stable identity from the search layer; passed through untouched. */
  pageid?: number;
}

export interface ScoredAnchorCandidate {
  title: string;
  pageid?: number;
  score: number;
  /** Whether the candidate looks off-target (history/list/disambiguation). */
  offTarget: boolean;
  /** Short, user-readable explanation of the score / rejection. */
  reason: string;
}

export interface SelectAnchorParams {
  /** The concept title we searched for (e.g. an AI-decomposed topic title). */
  topicTitle: string;
  /** Search result candidates, in the order the search API returned them. */
  candidates: AnchorCandidate[];
  /**
   * Lowercased goal-context terms (goal title, outcome, mini-goal words).
   * Optional — when omitted, only title-match signals drive the ranking.
   */
  contextTerms?: string[];
}

export interface AnchorSelection {
  /** The single best anchor, or null when there are no candidates. */
  anchor: ScoredAnchorCandidate | null;
  /** All candidates, highest goal-usefulness first. */
  ranked: ScoredAnchorCandidate[];
  /** Near-misses that lost the anchor slot, with reasons. */
  rejected: ScoredAnchorCandidate[];
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
}

function isOffTarget(title: string): boolean {
  const lower = title.toLowerCase().trim();
  if (lower.includes('(disambiguation)')) return true;
  return OFF_TARGET_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function scoreCandidate(
  candidate: AnchorCandidate,
  topicTitle: string,
  contextTerms: string[],
): ScoredAnchorCandidate {
  const title = candidate.title;
  const lowerTitle = title.toLowerCase().trim();
  const reasons: string[] = [];

  let score = 0;

  // 1. Exact match with the searched concept.
  if (lowerTitle === topicTitle.toLowerCase().trim()) {
    score += EXACT_TITLE_MATCH_BONUS;
    reasons.push('exact match for the searched concept');
  }

  // 2. Token overlap with the searched concept title.
  const topicTokens = new Set(tokenize(topicTitle));
  const titleTokens = tokenize(title);
  const overlap = titleTokens.filter((t) => topicTokens.has(t)).length;
  if (overlap > 0) {
    score += overlap * TOKEN_OVERLAP_BONUS;
    reasons.push(`${overlap} shared term${overlap === 1 ? '' : 's'} with the concept`);
  }

  // 3. Goal-context term matches — usefulness, not centrality.
  let contextMatches = 0;
  for (const term of contextTerms) {
    if (term && lowerTitle.includes(term)) contextMatches++;
  }
  if (contextMatches > 0) {
    score += contextMatches * CONTEXT_TERM_BONUS;
    reasons.push(`${contextMatches} goal-context match${contextMatches === 1 ? '' : 'es'}`);
  }

  // 4. Off-target penalty.
  const offTarget = isOffTarget(title);
  if (offTarget) {
    score -= OFF_TARGET_PENALTY;
    reasons.push('looks historically/topically adjacent, not the concept itself');
  }

  return {
    title,
    pageid: candidate.pageid,
    score,
    offTarget,
    reason: reasons.length > 0 ? reasons.join('; ') : 'no strong goal signal',
  };
}

// ---------------------------------------------------------------------------
// Core exported function
// ---------------------------------------------------------------------------

/**
 * Selects the single best anchor article for a topic from its search
 * candidates, ranking by learner-goal usefulness and penalising off-target
 * pages. Search position is used only as a tie-breaker, so a clearly more
 * relevant lower-ranked result wins over a higher-ranked off-target one.
 */
export function selectAnchorArticle(params: SelectAnchorParams): AnchorSelection {
  const { topicTitle, candidates, contextTerms = [] } = params;

  if (candidates.length === 0) {
    return { anchor: null, ranked: [], rejected: [] };
  }

  // Score every candidate, remembering its original search position.
  const scored = candidates.map((candidate, index) => ({
    ...scoreCandidate(candidate, topicTitle, contextTerms),
    _index: index,
  }));

  // Highest goal-usefulness first; ties keep the original search order so we
  // never reorder gratuitously.
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a._index - b._index;
  });

  const ranked: ScoredAnchorCandidate[] = scored.map(({ _index, ...rest }) => rest);

  return {
    anchor: ranked[0] ?? null,
    ranked,
    rejected: ranked.slice(1),
  };
}
