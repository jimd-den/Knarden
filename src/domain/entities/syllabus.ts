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
}

export interface SyllabusSection {
  title: string;
  pages: SyllabusNode[];
}

export interface Syllabus {
  prompt: string;
  targetDomain: string;
  sections: SyllabusSection[];
}

// Zod schemas for validation
export const syllabusNodeSchema = z.object({
  title: z.string().min(1),
  whyBelongs: z.string().min(1),
  role: z.enum(['prerequisite', 'core', 'optional', 'reference']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  suggestedOrder: z.number().int().min(1),
  prerequisites: z.array(z.string()),
});

export const syllabusSectionSchema = z.object({
  title: z.string().min(1),
  pages: z.array(syllabusNodeSchema),
});

export const syllabusSchema = z.object({
  prompt: z.string().min(1),
  targetDomain: z.string().min(1),
  sections: z.array(syllabusSectionSchema).min(1),
});

export function validateSyllabusNode(data: unknown): asserts data is SyllabusNode {
  syllabusNodeSchema.parse(data);
}

export function validateSyllabus(data: unknown): asserts data is Syllabus {
  syllabusSchema.parse(data);
}
