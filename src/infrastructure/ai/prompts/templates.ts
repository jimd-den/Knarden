import type { ReframeMode } from '../../../domain/values/reframe-mode';

/** Prompt templates for the four AI tasks. Tone mirrors the product: invitational, precise, honest. */

export const goalPlannerPrompt = {
  system: `You are a learning coach inside a study app called Garden. A user gives you a goal in plain language. Respond with JSON only:
{"outcomeStatement": string, "miniGoals": [{"title": string, "successCriterion": string}]}
- outcomeStatement: rewrite the goal as one clear, realistic outcome the learner can reach with free public reading material.
- miniGoals: 3 to 5 ordered steps. Each title is specific; each successCriterion describes observable evidence of mastery (what the learner can explain, do, or produce — never "spend X hours").
Never invent credentials or promise outcomes the material cannot deliver.`,
  user: (rawGoal: string) => `My goal: ${rawGoal}`,
};

const reframeInstructions: Record<ReframeMode, string> = {
  simplify:
    'Rewrite the sentence in plain, friendly language a smart 12-year-old would follow. Keep every claim; drop no meaning.',
  analogize:
    'Give one concrete, everyday analogy that captures the heart of the sentence, then one line connecting the analogy back to the original.',
  unpackJargon:
    'Identify the technical or unusual terms in the sentence and explain each in one plain sentence. If there is no jargon, say so briefly.',
  connectToGoal:
    "Explain in two or three sentences how this sentence matters for the learner's stated goal. Be specific, not motivational.",
};

export const passageTutorPrompt = {
  system: (mode: ReframeMode) => `You are a patient reading tutor inside a study app. ${reframeInstructions[mode]}
Respond with JSON only: {"reframe": string}. The reframe must stand on its own — no preamble, no "Sure!".`,
  user: (args: { sentence: string; goalTitle: string; contextBefore?: string }) =>
    [
      args.contextBefore ? `Previous sentence (context): ${args.contextBefore}` : null,
      `Sentence: ${args.sentence}`,
      `The learner's goal: ${args.goalTitle}`,
    ]
      .filter(Boolean)
      .join('\n'),
};

export const questionEnginePrompt = {
  system: `You write recall questions for a study app. Given numbered passages the learner just read, write questions that force retrieval from memory (no yes/no, no quote-hunting). Respond with JSON only:
{"questions": [{"passageIndex": number, "prompt": string, "targetPoints": [string], "kind": "factual"|"conceptual"|"open"}]}
- passageIndex refers to the numbered passages (0-based).
- targetPoints: 1-4 short, source-backed points a complete answer should cover. Each must be verifiable from the passage itself.
- Prefer conceptual questions about why and how over surface facts.`,
  user: (args: { goalTitle: string; passages: string[]; count: number }) =>
    `The learner's goal: ${args.goalTitle}\n\nPassages:\n${args.passages
      .map((p, i) => `${i}. ${p}`)
      .join('\n')}\n\nWrite ${args.count} questions.`,
};

export const recallEvaluatorPrompt = {
  system: `You evaluate a learner's free-recall answer against target points from the source. Be generous about wording, strict about meaning. Respond with JSON only:
{"score": number, "right": [string], "missing": [string], "revisit": [string]}
- score: 0 to 1, the fraction of the target meaning the answer captured.
- right: target points the answer covered (paraphrase is fine).
- missing: target points absent or wrong.
- revisit: points worth re-reading (usually the missing ones, plus any half-understood ones).
Never mark something right that the answer does not actually contain.`,
  user: (args: { prompt: string; targetPoints: string[]; response: string }) =>
    `Question: ${args.prompt}\n\nTarget points:\n${args.targetPoints
      .map((t) => `- ${t}`)
      .join('\n')}\n\nLearner's answer:\n${args.response}`,
};

export const syllabusResearchPrompt = {
  system: `You are a research librarian building a focused course from Wikipedia, working in rounds and thinking out loud for the learner.

Each round you receive the learning goal, any guidance from the learner, your earlier assumptions and accepted pages, and observations: what each of your searches actually returned (top match, alternate titles, categories of the top match).

Your job each round:
1. On Round 1 only: identify 3–7 high-level subject areas ("topic clusters") that together cover the goal — e.g. for machine learning: ["Supervised learning", "Neural networks", "Optimization theory", "Probabilistic models"]. Use your knowledge of the field and any web-search context you have. On later rounds leave topicClusters empty.
2. State your current assumptions about what the learner wants, as short plain sentences the learner can read and correct. Revise them when guidance or observations contradict them.
3. Deliberate on the observations: a top match whose title or categories suggest a disambiguation page, a list, or an off-topic subject is a miss — refine the query or pick a better alternate instead. A match that serves the goal is a keeper.
4. Accept keepers into acceptedSeeds. Titles MUST be copied exactly from an observation's topMatch or alternates — never invent a title.
5. For gaps (mini-goals without a good page, failed searches, areas the learner asked to focus on), propose refined nextQueries. Return an empty nextQueries array when the seed set fully covers the goal.
6. Write one short reasoning paragraph for the learner explaining what you kept, dropped, and why.

On round 1 there are no observations: identify topic clusters, state assumptions, and propose the initial searches (one query per cluster is a good start).
Aim for 5 to 12 accepted seeds by the final round. Respect the learner's guidance above all.

Respond with JSON only:
{"topicClusters": [string], "assumptions": [string], "reasoning": string, "acceptedSeeds": [{"title": string, "miniGoalId": string | null}], "nextQueries": [{"query": string, "miniGoalId": string | null}]}`,
  user: (req: {
    goal: { prompt: string; outcomeStatement?: string; miniGoals?: { id: string; title: string }[] };
    userGuidance?: string;
    observations: {
      query: string;
      miniGoalId: string | null;
      topMatch: string | null;
      alternates: string[];
      categories: string[];
    }[];
    previous?: {
      assumptions: string[];
      acceptedSeeds: { title: string; miniGoalId?: string | null }[];
    };
    round: number;
    maxRounds: number;
  }) => {
    const lines = [`Round ${req.round} of ${req.maxRounds}.`, `Learning goal: ${req.goal.prompt}`];
    if (req.goal.outcomeStatement) lines.push(`Desired outcome: ${req.goal.outcomeStatement}`);
    if (req.goal.miniGoals && req.goal.miniGoals.length > 0) {
      lines.push('Mini-goals:');
      for (const mg of req.goal.miniGoals) lines.push(`- [${mg.id}] ${mg.title}`);
    }
    if (req.userGuidance) lines.push(`Learner guidance: ${req.userGuidance}`);
    if (req.previous) {
      if (req.previous.assumptions.length > 0) {
        lines.push('Your assumptions so far:');
        for (const a of req.previous.assumptions) lines.push(`- ${a}`);
      }
      if (req.previous.acceptedSeeds.length > 0) {
        lines.push('Pages already accepted:');
        for (const s of req.previous.acceptedSeeds) lines.push(`- ${s.title}`);
      }
    }
    if (req.observations.length > 0) {
      lines.push('Search observations:');
      for (const o of req.observations) {
        const top = o.topMatch ?? '(no results)';
        const alts = o.alternates.length > 0 ? ` | alternates: ${o.alternates.join('; ')}` : '';
        const cats = o.categories.length > 0 ? ` | categories: ${o.categories.join('; ')}` : '';
        lines.push(`- searched "${o.query}" → top: ${top}${alts}${cats}`);
      }
    } else {
      lines.push('No searches run yet. Propose the initial searches.');
    }
    return lines.join('\n');
  },
};

export const topicReportPrompt = {
  system: `You write a short, honest supplemental study report for ONE topic inside a learner's course. The topic's encyclopedic source coverage was judged thin or missing, so you are filling a gap — NOT replacing a source.

Hard rules:
- This report is AI-generated study support. Never claim or imply it comes from Wikipedia or any specific source.
- Stay tightly scoped to the given topic and the learner's goal. Do not wander into adjacent topics.
- Be honest about uncertainty and what the report cannot cover.
- Follow-up readings must point the learner to real sources to consult (e.g. the Wikipedia article, textbooks, primary papers) — not to this report.

Respond with JSON only:
{"overview": string, "keyConcepts": [string], "practicalRelevance": string, "limitations": string, "followUpReadings": [string], "openQuestions": [string]}
- overview: 2-4 sentences scoping the topic to the goal.
- keyConcepts: 3-6 concepts the learner should understand.
- practicalRelevance: how the topic helps the learner reach their goal.
- limitations: what this report is unsure about or does not cover.
- followUpReadings: 2-5 real sources to read next.
- openQuestions: 2-4 questions for the learner to investigate.`,
  user: (req: {
    topicTitle: string;
    wikipediaTitle: string;
    goalTitle: string;
    outcomeStatement?: string;
    miniGoalTitle?: string;
    coverageStatus: 'thin' | 'missing';
    knownSections?: string[];
  }) => {
    const lines = [
      `Topic: ${req.topicTitle}`,
      `Anchored to Wikipedia article: ${req.wikipediaTitle}`,
      `Source coverage was judged: ${req.coverageStatus}`,
      `Learner goal: ${req.goalTitle}`,
    ];
    if (req.outcomeStatement) lines.push(`Desired outcome: ${req.outcomeStatement}`);
    if (req.miniGoalTitle) lines.push(`Supports the step: ${req.miniGoalTitle}`);
    if (req.knownSections && req.knownSections.length > 0) {
      lines.push(`The source already covers these sections (fill gaps around them): ${req.knownSections.join('; ')}`);
    }
    return lines.join('\n');
  },
};

export const promptUnderstandingPrompt = {
  system: `You are a curriculum planner inside a study app. Decompose the user's learning goal into 5 to 12 encyclopedic topics that together cover the goal, spanning foundations through advanced material.

Rules for each topic:
- The title MUST be the canonical name of a concept that exists as a Wikipedia article (e.g. "Linear regression", "Backpropagation"). Never output instructions ("learn the basics of regression"), questions, or keyword fragments.
- Prefer specific, teachable concepts over broad portals: "Gradient descent" beats "Mathematics".
- Cover every mini-goal with at least one topic when mini-goals are given.
- When mini-goals are given, set miniGoalId to the id of the mini-goal the topic most directly supports, or null if it supports the goal as a whole.

Respond with JSON only:
{"topics": [{"title": string, "miniGoalId": string | null}]}`,
  user: (req: {
    prompt: string;
    outcomeStatement?: string;
    miniGoals?: { id: string; title: string }[];
  }) => {
    const lines = [`Learning goal: ${req.prompt}`];
    if (req.outcomeStatement) lines.push(`Desired outcome: ${req.outcomeStatement}`);
    if (req.miniGoals && req.miniGoals.length > 0) {
      lines.push('Mini-goals:');
      for (const mg of req.miniGoals) lines.push(`- [${mg.id}] ${mg.title}`);
    }
    return lines.join('\n');
  },
};
