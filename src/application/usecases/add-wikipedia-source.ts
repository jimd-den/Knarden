/**
 * Use case: addWikipediaSource
 *
 * Business context: This is the entry point for the "Find related Wikipedia
 * pages" feature. When a user picks a Wikipedia article from the discovery
 * flow, the system must:
 *   1. Fetch the page as clean plain text using the Wikipedia parse API.
 *   2. Ingest it as a 'wikipedia' kind source with a CC BY-SA attribution
 *      string and the canonical page URL persisted for legal compliance.
 *   3. Return the created Source entity so the presentation layer can navigate
 *      directly to the passage reader.
 *
 * Architecture: Application Use Case layer. This function is a thin
 * orchestrator that delegates to MediaWikiPort (infrastructure boundary) and
 * the existing addSource use case (domain segmentation + persistence). No
 * business logic lives here — it maps one system boundary to another.
 *
 * Design decision: No design pattern applied — a simple factory function
 * suffices because there is only one concrete strategy for fetching Wikipedia
 * text (KISS principle). If we ever add other encyclopaedia sources we would
 * introduce a Strategy pattern at that point.
 *
 * Dependency Minimalism: only the standard fetch (via MediaWikiPort) and the
 * existing addSource use case are used. No new dependencies.
 */

import type { MediaWikiPort } from '../../domain/ports/mediawiki';
import type { SourceRepo } from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';
import type { Source } from '../../domain/entities/source';
import type { GoalId } from '../../domain/values/ids';
import { makeAddSource } from './add-source';

export interface AddWikipediaSourceInput {
  /** The goal this source will belong to. */
  goalId: GoalId;
  /**
   * The exact Wikipedia article title (as returned by the search results).
   * Spaces are acceptable; the URL encoding is handled internally.
   */
  title: string;
}

export function makeAddWikipediaSource(deps: {
  mediawiki: MediaWikiPort;
  sourceRepo: SourceRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  /**
   * The inner addSource use case handles segmentation and persistence.
   * We compose it here rather than duplicating that logic — Open/Closed
   * principle: addSource is open for extension via its input type.
   */
  const addSource = makeAddSource({
    sourceRepo: deps.sourceRepo,
    ids: deps.ids,
    clock: deps.clock,
  });

  return async function addWikipediaSource(
    input: AddWikipediaSourceInput,
  ): Promise<Source> {
    const timestamp = new Date().toISOString();
    console.log(
      `[${timestamp}] [addWikipediaSource] called with args: ${JSON.stringify(input)}`,
    );

    const title = input.title.trim();

    /**
     * Wikipedia canonical URLs use underscores for spaces. This converts the
     * human-readable title (e.g. "Machine learning") to the URL segment form
     * (e.g. "Machine_learning"). We do not use encodeURIComponent here because
     * that would percent-encode underscores, breaking the canonical form.
     */
    const urlTitle = title.replace(/ /g, '_');
    const wikipediaUrl = `https://en.wikipedia.org/wiki/${urlTitle}`;

    /**
     * Fetch clean plain text via the Wikipedia parse API. Option B: we let
     * Wikipedia's own renderer convert wikitext to HTML, then strip the tags.
     * This avoids maintaining a wikitext parser in the domain layer.
     */
    const sections = await deps.mediawiki.getPageSections(title);

    /**
     * CC BY-SA 4.0 attribution string. The product spec (§Wikipedia sourcing
     * and licensing) requires preserving attribution for all reused Wikipedia
     * content. The format below follows Wikipedia's standard attribution notice.
     */
    const attribution = `Wikipedia contributors — "${title}" — Wikipedia, CC BY-SA 4.0 — ${wikipediaUrl}`;

    const source = await addSource({
      goalId: input.goalId,
      title,
      kind: 'wikipedia',
      attribution,
      wikipediaUrl,
      sections,
    });

    console.log(
      `[${new Date().toISOString()}] [addWikipediaSource] succeeded. Result: ${JSON.stringify({ id: source.id, title: source.title })}`,
    );

    return source;
  };
}
