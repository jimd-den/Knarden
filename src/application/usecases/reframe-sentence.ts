import type { PassageTutorPort, ReframeRequest } from '../ports/ai';

/** Returns the reframe text; saving it as a Note is a separate, user-chosen act. */
export function makeReframeSentence(deps: { passageTutor: PassageTutorPort }) {
  return async function reframeSentence(req: ReframeRequest): Promise<string> {
    return deps.passageTutor.reframe(req);
  };
}
