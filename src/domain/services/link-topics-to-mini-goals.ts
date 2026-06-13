/**
 * Topic ↔ Mini-Goal Linking Domain Service
 *
 * Business context:
 * A generated syllabus is only actionable when its topics connect back to the
 * learner's mini-goals — otherwise the roadmap floats beside the goal structure
 * instead of supporting it. This service assigns each syllabus topic to the
 * mini-goal it most plausibly serves, using two signals in priority order:
 *
 *   1. **Seed origin** — When a topic was discovered by crawling outward from a
 *      seed page that was itself resolved from a mini-goal's title, that
 *      mini-goal is the topic's provenance. This is exact and always wins.
 *
 *   2. **Token overlap** — Otherwise we compare the topic's title tokens with
 *      each mini-goal's title and success criterion tokens. The mini-goal with
 *      the highest overlap (at least one meaningful shared token) is chosen.
 *
 * Why not an LLM call? Linking happens at save time after the user approves the
 * syllabus; it must be instant, offline-safe, and deterministic. Token overlap
 * is transparent and testable. If quality feedback demands it, an AI port can
 * replace the fallback without changing callers (Strategy-friendly seam).
 *
 * Clean Architecture: Pure Domain Service. No I/O, no side effects.
 */

import type { MiniGoal } from '../entities/mini-goal';
import type { MiniGoalId } from '../values/ids';

/** The minimal shape of a topic this service needs to link. */
export interface LinkableTopic {
  title: string;
  /** Seed page title whose crawl discovered this topic, when known. */
  discoveredViaSeed?: string;
}

/** Maps a seed page title to the mini-goal that produced it (null = LLM seed). */
export type SeedOriginMap = Map<string, MiniGoalId | null>;

/**
 * Common English words that carry no topical signal. Without this filter,
 * phrases like "Understand the basics of X" would overlap with every topic.
 */
const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'into', 'from', 'about', 'what', 'how',
  'why', 'when', 'can', 'you', 'your', 'basics', 'basic', 'understand',
  'understanding', 'learn', 'learning', 'know', 'introduction', 'intro',
  'concepts', 'concept', 'topics', 'topic', 'able', 'will', 'this', 'that',
]);

/**
 * Splits text into lowercase alphanumeric tokens, dropping stopwords and
 * tokens too short to be meaningful (≤ 2 chars).
 */
export function tokenize(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
  return new Set(tokens);
}

/** Counts how many tokens the two sets share. */
function overlapCount(a: Set<string>, b: Set<string>): number {
  let count = 0;
  for (const token of a) {
    if (b.has(token)) count++;
  }
  return count;
}

/**
 * Picks the best mini-goal for a single topic, or null when no signal exists.
 *
 * Tie-breaking: when two mini-goals overlap equally, the one with the lower
 * `order` wins — earlier mini-goals are the more foundational anchor.
 */
export function linkTopicToMiniGoal(
  topic: LinkableTopic,
  miniGoals: MiniGoal[],
  seedOrigins?: SeedOriginMap,
): MiniGoalId | null {
  // Signal 1: exact seed provenance.
  if (topic.discoveredViaSeed && seedOrigins) {
    const origin = seedOrigins.get(topic.discoveredViaSeed);
    if (origin) return origin;
  }

  // Signal 2: token overlap between topic title and mini-goal text.
  const topicTokens = tokenize(topic.title);
  if (topicTokens.size === 0) return null;

  let best: { id: MiniGoalId; score: number; order: number } | null = null;
  for (const mg of miniGoals) {
    const mgTokens = tokenize(`${mg.title} ${mg.successCriterion}`);
    const score = overlapCount(topicTokens, mgTokens);
    if (score === 0) continue;
    if (!best || score > best.score || (score === best.score && mg.order < best.order)) {
      best = { id: mg.id, score, order: mg.order };
    }
  }

  return best ? best.id : null;
}
