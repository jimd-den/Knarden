import { create } from 'zustand';

import type { Question } from '@/domain/entities/question';

/**
 * Hands a recall queue from whichever surface built it (passage "test
 * me" or the review queue) to the recall screen. Ephemeral by design —
 * attempts and mastery persist through the use cases, the queue does not.
 */
interface RecallSessionState {
  queueId: string | null;
  questions: Question[];
  /** Where to return when the session ends. */
  returnTo: string;
  beginSession: (queueId: string, questions: Question[], returnTo: string) => void;
  clear: () => void;
}

export const useRecallSession = create<RecallSessionState>((set) => ({
  queueId: null,
  questions: [],
  returnTo: '/',
  beginSession: (queueId, questions, returnTo) => set({ queueId, questions, returnTo }),
  clear: () => set({ queueId: null, questions: [], returnTo: '/' }),
}));
