/**
 * Wikipedia URL Value Helper
 *
 * Business context:
 * Several layers need the canonical English-Wikipedia URL for a page title
 * (attribution, syllabus topic storage, report follow-up links). The rule is
 * the same everywhere: spaces become underscores and the title is appended to
 * the canonical /wiki/ path. We keep one pure helper so the rule lives in a
 * single place and the domain never reaches into infrastructure for it.
 *
 * We deliberately avoid encodeURIComponent: it would percent-encode the
 * underscores that Wikipedia's canonical URLs require.
 *
 * Clean Architecture: Domain value helper. Pure function, no I/O.
 */

export function wikipediaUrlForTitle(title: string): string {
  const urlTitle = title.trim().replace(/ /g, '_');
  return `https://en.wikipedia.org/wiki/${urlTitle}`;
}
