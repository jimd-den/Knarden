import { z } from 'zod';

import type { CoverageStatus } from '../values/coverage-status';

export type CoverageRole = 'prerequisite' | 'core' | 'optional' | 'reference';
export type SyllabusDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface SyllabusNode {
  title: string;
  whyBelongs: string;
  role: CoverageRole;
  difficulty: SyllabusDifficulty;
  suggestedOrder: number;
  prerequisites: string[];
  /** Seed page whose crawl discovered this node — provenance for mini-goal linking. */
  discoveredViaSeed?: string;
  // ── Coverage-aware enrichment (populated during assembly) ──────────────
  /** Canonical Wikipedia URL for this node's article. */
  wikipediaUrl?: string;
  /** Most relevant section headings inside the anchor article, goal-ranked. */
  relevantSections?: string[];
  /** Why reading this topic advances the learner's goal (section-aware). */
  whyHelpful?: string;
  /** Honest note on what this source is weak on or does not cover. */
  limitations?: string;
  /** Recommended sublinks / next pages to read after this one. */
  recommendedNextTitles?: string[];
  /** Deterministic judgement of how well the source covers the goal. */
  coverageStatus?: CoverageStatus;
}

export interface SyllabusSection {
  title: string;
  pages: SyllabusNode[];
}

/** Records which mini-goal (if any) produced a seed page during resolution. */
export interface SeedOrigin {
  seedTitle: string;
  /** MiniGoalId as a plain string, or null for AI/prompt-derived seeds. */
  miniGoalId: string | null;
}

export interface Syllabus {
  prompt: string;
  targetDomain: string;
  sections: SyllabusSection[];
  /** Seed provenance captured during generation; consumed at save time. */
  seedOrigins?: SeedOrigin[];
}

// Zod schemas for validation
export const syllabusNodeSchema = z.object({
  title: z.string().min(1),
  whyBelongs: z.string().min(1),
  role: z.enum(['prerequisite', 'core', 'optional', 'reference']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  suggestedOrder: z.number().int().min(1),
  prerequisites: z.array(z.string()),
  discoveredViaSeed: z.string().optional(),
  wikipediaUrl: z.string().optional(),
  relevantSections: z.array(z.string()).optional(),
  whyHelpful: z.string().optional(),
  limitations: z.string().optional(),
  recommendedNextTitles: z.array(z.string()).optional(),
  coverageStatus: z.enum(['sufficient', 'thin', 'missing']).optional(),
});

export const syllabusSectionSchema = z.object({
  title: z.string().min(1),
  pages: z.array(syllabusNodeSchema),
});

export const seedOriginSchema = z.object({
  seedTitle: z.string().min(1),
  miniGoalId: z.string().nullable(),
});

export const syllabusSchema = z.object({
  prompt: z.string().min(1),
  targetDomain: z.string().min(1),
  sections: z.array(syllabusSectionSchema).min(1),
  seedOrigins: z.array(seedOriginSchema).optional(),
});

export function validateSyllabusNode(data: unknown): asserts data is SyllabusNode {
  syllabusNodeSchema.parse(data);
}

export function validateSyllabus(data: unknown): asserts data is Syllabus {
  syllabusSchema.parse(data);
}
