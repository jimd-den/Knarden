import { z } from 'zod';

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
  /** One sentence explaining why the learner should read this page for their goal. */
  whyRead?: string;
  /** Known gap or weakness in this Wikipedia article the learner should be aware of. */
  articleCritique?: string;
  /** Most relevant outgoing links from this page, in recommended reading priority. */
  keySublinks?: string[];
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
  whyRead: z.string().optional(),
  articleCritique: z.string().optional(),
  keySublinks: z.array(z.string()).optional(),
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
