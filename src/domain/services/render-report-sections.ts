/**
 * Report-to-Reading Rendering Domain Service
 *
 * Business context:
 * A generated chapter must read like any other chapter in the living textbook:
 * the learner opens it inline alongside the Wikipedia chapters. To flow through
 * the same reader (and the same recall pipeline), a TopicReport is rendered
 * into ordered titled sections of plain prose, exactly the shape the source
 * ingestion expects.
 *
 * The first section makes the provenance unmistakable in the reading itself —
 * the reader should never be in doubt that this chapter is AI-generated
 * supplemental material rather than a sourced article.
 *
 * Clean Architecture: Pure Domain Service. No I/O; returns plain data.
 */

import type { TopicReport } from '../entities/topic-report';

export interface RenderedSection {
  title: string;
  text: string;
}

/**
 * Renders a TopicReport into reading sections. Empty parts are skipped so the
 * chapter never shows hollow headings.
 */
export function renderReportToSections(report: TopicReport): RenderedSection[] {
  const sections: RenderedSection[] = [];

  // Lead with an explicit provenance line so it is part of the reading itself.
  const overview =
    'This is AI-generated supplemental material, not a primary source. ' +
    report.overview;
  sections.push({ title: 'Overview', text: overview });

  if (report.keyConcepts.length > 0) {
    sections.push({
      title: 'Key concepts',
      text: report.keyConcepts.map((c) => `${c}.`).join(' '),
    });
  }

  if (report.practicalRelevance.trim()) {
    sections.push({ title: 'Why this matters for your goal', text: report.practicalRelevance });
  }

  if (report.limitations.trim()) {
    sections.push({ title: 'Limitations and uncertainty', text: report.limitations });
  }

  if (report.followUpReadings.length > 0) {
    sections.push({
      title: 'Suggested follow-up readings',
      text: report.followUpReadings.map((r) => `${r}.`).join(' '),
    });
  }

  if (report.openQuestions.length > 0) {
    sections.push({
      title: 'Open questions',
      text: report.openQuestions.map((q) => q).join(' '),
    });
  }

  return sections;
}
