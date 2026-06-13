import type { ChapterWriterPort } from '../../../application/ports/ai';

export const mockChapterWriter: ChapterWriterPort = {
  async rewriteChapter(req) {
    return `This is a rewritten version of "${req.chapterTitle}" for the goal "${req.goalTitle}". ${req.customPrompt}. The original content has been adapted to better serve your learning objectives.`;
  },
  async extendChapter(req) {
    return `This extension of "${req.chapterTitle}" addresses your request: ${req.extensionRequest}. Additional material has been generated to deepen your understanding of the subject as it relates to "${req.goalTitle}".`;
  },
};
