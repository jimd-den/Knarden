# Garden Product Specification Document

## Overview

Garden is a goal-driven study application that turns a learner’s desired outcome into a structured syllabus built from free internet resources, then walks the learner through surveying, sentence-level reading, questioning, recitation, review, and portfolio creation. The product is designed around evidence-backed learning methods including retrieval practice, spacing, and autonomy-supportive motivation.[cite:15][cite:16][cite:21][cite:24][cite:35][cite:44]

The central promise is simple: enter a goal, grow it into mini-goals, build a free custom class, move through the material one thought at a time, and convert the resulting work into public proof of skill.

## Product Vision

The product should help users create their own class from the open internet and make the valuable parts of learning—reading carefully, asking questions, recalling from memory, revisiting weak areas, and synthesizing outputs—feel easy to begin and satisfying to repeat. Retrieval practice strengthens memory when learners recall information from memory, and spacing review over time improves retention relative to massed study.[cite:21][cite:24][cite:16]

The product should avoid shallow gamification and instead make progress visible through mastery, clarity, ownership, and portfolio-grade artifacts. Autonomy, competence, and relatedness are central conditions for intrinsic motivation in self-determination theory, making user choice and visible growth product-level requirements rather than cosmetic features.[cite:35][cite:38][cite:44][cite:55]

The long-term ambition is to produce a learning path and evidence trail that is more effective and more legible than conventional passive coursework, beginning with whatever goal the user enters.

## Problem Statement

Most study tools fail in one of five ways:

- They stop at storage and annotation rather than helping learners turn material into usable understanding.
- They focus on passive consumption instead of recall, question generation, and spaced return.[cite:21][cite:24]
- They trust AI too early and too completely in curriculum construction.
- They do not create credible external evidence that the learner can show to employers or mentors.[cite:66][cite:69][cite:75]
- They feel rigid, boring, or administratively heavy, which increases friction and reduces consistent use.[cite:34][cite:37]

Learners need a system that can transform a real goal into a personalized curriculum, guide them through proven learning behaviors, preserve human oversight, and produce a portfolio that demonstrates both thought and skill.

## Product Principles

1. The core action must feel good on its own.
2. Valuable actions must be easier than passive drift.[cite:34][cite:37]
3. Every feedback signal must map to real learning behavior.
4. The user should remain in control of goals, style, models, and pacing.[cite:35][cite:44]
5. AI should amplify judgment, not replace it.
6. Every major system should be explainable and overrideable.
7. The product should generate proof, not just activity.

## Target Users

### Primary users

- Self-directed learners building knowledge toward a personal or professional goal.
- Students who want a more guided and active alternative to static reading.
- Career-switchers or builders using free public material instead of formal coursework.

### Secondary users

- Teachers or tutors assembling custom reading tracks.
- Lifelong learners who want a notebook plus syllabus plus review engine.
- Hiring managers, mentors, and professionals reviewing a learner’s body of work.[cite:66][cite:72][cite:75]

## Primary Use Cases

- Learn a new subject from free internet material.
- Turn a vague goal into a structured study plan.
- Build a static syllabus from an existing syllabus when one can be found.
- Build a composite syllabus from related syllabi when no direct syllabus exists.
- Build a Wikipedia-first syllabus when higher-structure sources are unavailable or when the user wants a free encyclopedic foundation.[cite:74][cite:77]
- Read dense material sentence by sentence with AI-assisted reframing.
- Generate and answer questions tied to specific passages.
- Run spaced review sessions based on mastery signals.
- Build a portfolio that shows knowledge, process, artifacts, and external critique.
- Request critique from professionals in the field and attach that critique to the portfolio.

## User Journey

### 1. Plant a goal

The user enters a desired outcome in plain language. The system transforms that goal into a clearer outcome, identifies constraints, and proposes what success would look like.

### 2. Define mini-goals

The system proposes a small set of mini-goals and coaches the user into making them specific, measurable, and realistic. User approval is required before the structure is finalized.

### 3. Build the syllabus

The system follows a sourcing hierarchy rather than trusting generation alone:

1. Try to locate an existing syllabus for the target goal or adjacent subject.
2. If none is found, synthesize a static syllabus from multiple related syllabi.
3. If that is still insufficient, build a structured Wikipedia-first syllabus from relevant pages and sections.[cite:74][cite:77]
4. Fill remaining gaps with other public sources, preserving attribution and rationale.

### 4. Survey the material

The learner previews headings, summaries, central questions, and prerequisite concepts before deep reading.

### 5. Read sentence by sentence

The user reads through sentence-sized units with note-taking, reframing, and question creation available in context.

### 6. Recite and answer

The system prompts the learner to recall key ideas before revealing support, because retrieval practice is more effective when recall comes before checking.[cite:21][cite:24]

### 7. Review over time

The system resurfaces weak concepts later according to spacing and mastery signals, because spaced review improves retention over time.[cite:15][cite:16]

### 8. Publish proof

The system converts the learning process into a portfolio or public learning log with artifacts, reflections, outputs, revisions, and optionally professional critique. Strong portfolios are clearer to employers when they show process, evidence, role, and relevance to target opportunities.[cite:66][cite:69][cite:72][cite:75]

## Functional Requirements

### Goal and planning

- Create a new long-term goal.
- Rewrite vague goals into clearer outcome statements.
- Generate mini-goal suggestions.
- Support user editing and approval of all proposed goals.
- Store evidence criteria for what “done” means.
- Support goal-specific target roles or career pathways for later portfolio framing.[cite:72][cite:75]

### Resource discovery and syllabus generation

- Search public web resources.
- Locate existing syllabi where possible.
- Extract structures from public syllabi into reusable outlines.
- Merge related syllabi into a composite static syllabus when needed.
- Build a Wikipedia-first syllabus from relevant pages, sections, and linked prerequisites when no stronger structure exists.[cite:74][cite:77]
- Ingest article, wiki-style, PDF, EPUB, and transcript-like material where permitted.
- Score resources on relevance, readability, credibility, and completeness.
- Extract candidate sections from sources.
- Sequence sources into a syllabus with prerequisite awareness.
- Mark each syllabus item with reason for inclusion and source traceability.
- Allow the user to ask questions directly about the syllabus structure, rationale, and coverage.

### Wikipedia sourcing and licensing

Wikipedia text can generally be reused under CC BY-SA when attribution, share-alike, and notice requirements are followed, and any modifications must be indicated in a reasonable way.[cite:68][cite:74][cite:77]

Requirements:

- Track the Wikipedia page URL and title for every reused section.[cite:77]
- Preserve attribution metadata for reused text.[cite:77]
- Indicate when a section is modified, rewritten, or summarized.[cite:77]
- Include licensing notices where distributed outputs require them under CC BY-SA.[cite:68][cite:77]
- Treat media separately because images and other files may carry different licenses.[cite:77]

### Reading system

- Build an outline before reading.
- Present content one sentence at a time or in very small units.
- Support scrolling or paging to next sentence.
- Allow inline notes, highlights, saved questions, and saved reframes.
- Allow the user to switch typography, animation, and theme without leaving the reading session.
- Allow the user to ask the current syllabus, section, or passage direct questions.

### Reframing and tutoring

- Reframe a sentence in simpler language.
- Support “explain like I’m five” style breakdowns using smaller or cheaper models where appropriate.
- Expand jargon.
- Generate analogy or concrete example.
- Connect a passage to the learner’s stated goal.
- Generate follow-up questions or checks for understanding.
- Let the user define a custom rewrite prompt and choose the model used for rewriting.[cite:64][cite:76]

### Question and recall engine

- Generate questions from a sentence, section, or mini-goal.
- Support user-authored questions.
- Support multiple question types: factual, conceptual, comparative, transfer, and open-ended.
- Hide or dim the source during recall.
- Evaluate free response or structured answers.
- Provide feedback grounded in source-backed target points.
- Allow the user to ask questions about the syllabus itself, not only the source content.

### Review and mastery

- Schedule reviews over time based on accuracy, confidence, and delay.
- Track concept-level mastery state.
- Resurface weak areas for additional retrieval.
- Provide a review queue that opens directly into the next due action.

### Personalization and visual flexibility

- User-selectable themes and color systems.
- User-selectable fonts and font pairings.
- Google Fonts browsing and downloading, including variable font support where available.[cite:52][cite:56][cite:58]
- Motion profile controls from off to experimental.
- Saved presets for reading style.
- Per-goal overrides for style presets.

### Portfolio system

- Generate a portfolio from learning artifacts.
- Allow the user to select which goals, outputs, notes, rewrites, questions, answers, reflections, and critique to publish.
- Create project-style case studies that explain the goal, syllabus strategy, methods, tools, and outcomes.[cite:66][cite:72][cite:75]
- Show evidence of process rather than only final statements of achievement.[cite:69][cite:75]
- Support private, unlisted, and public visibility modes.
- Support export or shareable pages.
- Allow linking to target job roles or industries for framing relevance.[cite:72][cite:75]

### Professional critique system

- Let users request critique from professionals in a field.
- Capture reviewer profile, expertise, pricing, and scope.
- Attach critique to a goal, syllabus, artifact, or portfolio item.
- Distinguish paid human critique from AI-generated feedback.
- Support asynchronous review workflows and revision cycles.

## Learning Science Requirements

The product should operationalize the following research-backed methods:

### Retrieval practice

The system should require recall before reveal whenever feasible. Retrieval practice strengthens learning by forcing information to be brought to mind from memory rather than simply re-read.[cite:21][cite:24]

### Spacing

The product should revisit concepts after time has passed rather than encouraging only same-session repetition, because spaced practice improves retention relative to cramming.[cite:15][cite:16]

### Autonomy support

The product should let users choose goals, edit mini-goals, select study styles, select model strategies where allowed, and override AI suggestions, because autonomy supports intrinsic motivation.[cite:35][cite:38][cite:44][cite:55]

### Competence support

The system should show progress in concrete, skill-relevant ways: clearer recall, stronger concept coverage, reduced prompting, better transfer performance, and stronger public artifacts.[cite:35][cite:38]

## AI System Architecture

The AI stack should be modular rather than monolithic. Different tasks require different behaviors, model sizes, latency budgets, and trust levels.

### Architectural goals

- Use the smallest sufficient model for each task.
- Keep all model calls behind replaceable ports and adapters.
- Support OpenRouter as a primary routing layer for model choice and fallbacks, since it exposes a unified API, model catalog access, and compatible SDK patterns.[cite:64][cite:67][cite:73][cite:76]
- Allow the system to swap in better or cheaper models over time without rewriting the domain layer.[cite:64][cite:76]

### Subsystems

- Goal Planner: transforms user goals into structured outcomes and mini-goals.
- Syllabus Finder: searches for existing syllabi and related curricula before generation.
- Curriculum Composer: sequences sources into a coherent syllabus.
- Wikipedia Composer: assembles a Wikipedia-first syllabus when needed.[cite:74][cite:77]
- Passage Tutor: handles sentence reframing and explanation.
- Small-Model Simplifier: handles cheap or local breakdowns such as “explain like I’m five.”
- Question Engine: generates and expands question sets.
- Recall Evaluator: scores learner answers against source-backed criteria.
- Review Scheduler: selects what to revisit and when.
- Embedding Search Layer: matches goals, notes, sources, and weak concepts semantically.
- Portfolio Narrator: helps convert artifacts into explainable public case studies.
- Critique Coordinator: routes requests to professional reviewers and organizes feedback.

### Model routing policy

- Use strong reasoning models for goal decomposition, syllabus planning, and conflict resolution.
- Use smaller or cheaper models for rewrites, simplifications, tagging, and localized passage operations.
- Use deterministic or rules-based systems first for scheduling, attribution tracking, and state transitions.
- Allow user model selection for rewrite and explanation tasks through OpenRouter-compatible model slugs when enabled.[cite:64][cite:76]

### OpenRouter integration

OpenRouter provides a unified API endpoint, model listing support, SDKs, and OpenAI-compatible access patterns, making it suitable as a model routing layer for this product.[cite:64]

Requirements:

- Support OpenRouter API key connection.[cite:64]
- Support listing available models from the models endpoint or catalog.[cite:64][cite:76]
- Allow task-specific model preferences.
- Support drop-in OpenAI-compatible client configuration where appropriate.[cite:64]
- Preserve per-task fallbacks rather than relying on one global model choice.[cite:64][cite:67]

## Domain Model

### Core entities

- Goal
- MiniGoal
- Syllabus
- SyllabusItem
- Source
- SourceSection
- Passage
- Note
- UserQuestion
- GeneratedQuestion
- AnswerAttempt
- RecallFeedback
- MasteryState
- ReviewSession
- ReadingPreset
- ThemePreset
- PortfolioArtifact
- PortfolioProject
- CritiqueRequest
- CritiqueResponse
- ReviewerProfile

### Key value objects

- GoalOutcome
- EvidenceCriterion
- DifficultyLevel
- CredibilityScore
- RelevanceScore
- RecallScore
- ConfidenceScore
- ReviewDueAt
- SourceAttribution
- LicenseNotice
- ModelPreference

## Screen Inventory

### Garden screen

Purpose: overview of goals and immediate resume actions.

### Plot screen

Purpose: show the mini-goal structure, syllabus, and current study state.

### Passage screen

Purpose: reading, reframing, annotating, and capturing questions sentence by sentence.

### Recall screen

Purpose: answering questions with the source hidden or dimmed.

### Review queue screen

Purpose: fast entry into due concepts and weak areas.

### Studio screen

Purpose: style customization, theme control, font management, and model settings.

### Portfolio screen

Purpose: show a curated body of work that demonstrates knowledge, methods, and outcomes.[cite:66][cite:72][cite:75]

### Critique marketplace or review screen

Purpose: connect the learner’s work with professional human feedback and paid critique.

## Data and Content Requirements

- Every syllabus item must preserve source attribution.
- Passage fragments must retain linkage to their source section and original ordering.
- Notes and questions must be addressable at sentence and section level.
- AI-generated feedback must store its supporting reference points.
- Style presets must be independent from learning state.
- Portfolio artifacts must store provenance, visibility, and publication history.
- Rewritten Wikipedia-derived sections must preserve attribution and indicate modification state.[cite:77]

## Personalization Requirements

- Save multiple reading presets.
- Support per-goal visual identity.
- Learn preference suggestions from engagement, but never silently switch styles without consent.
- Provide a one-tap reset to safe defaults.
- Let users choose model preferences for tasks where configurable.

## Non-Functional Requirements

### Performance

- Sentence transitions must feel immediate.
- Changing themes or typography should not block reading.
- Review sessions must launch directly into the first due prompt.
- Heavy processing such as source parsing and syllabus generation should be asynchronous and observable.
- Model-routing and fallback logic should fail gracefully when a provider is unavailable.[cite:64][cite:67]

### Accessibility

- Reduced motion support.
- Adjustable font size and line width.
- High-contrast safe theme options.
- Keyboard and screen-reader support where applicable.
- Safe defaults for all experimental presentation modes.

### Explainability

- The user must be able to see why a source was selected.
- The user must be able to see why a review item is due.
- The user must be able to inspect or edit AI-produced mini-goals.
- The user must be able to inspect which model handled a configurable task when relevant.

### Reliability

- Partial failures in one AI subsystem must not corrupt the notebook or syllabus.
- All learning artifacts must persist independently of a specific model provider.
- Licensing and attribution data must persist with reusable content.[cite:77]

## Success Metrics

### Learning metrics

- Rate of completed recall attempts.
- Delayed recall accuracy over time.
- Percentage of mini-goals reaching mastery criteria.
- Reduction in repeated weak concepts.

### Product metrics

- Time to first successful study action.
- Goal-to-syllabus completion rate.
- Reading-to-recall conversion rate.
- Review queue completion rate.
- Reading preset adoption and retention.
- Percentage of goals that produce at least one publishable portfolio artifact.

### Experience metrics

- User-reported sense of clarity.
- User-reported sense of progress.
- Frequency of style customization without increased abandonment.
- Employer, mentor, or reviewer usefulness ratings on portfolio outputs.

## Non-Goals

- Replacing full accredited coursework in the short term.
- Maximizing passive screen time.
- Gamified retention through fear, streak pressure, or unrelated rewards.
- Allowing unrestricted styling that damages readability or comprehension.
- Publishing unverified AI claims as if they were proven skill.

## Release Phasing

### Phase 1

- Goal entry.
- Mini-goal planning.
- Source discovery.
- Existing syllabus detection.
- Basic syllabus generation.
- Sentence-level reader.
- Notes and saved questions.
- Basic free-response recall.

### Phase 2

- Wikipedia-first syllabus composer with attribution handling.[cite:74][cite:77]
- AI reframing modes.
- Advanced question expansion.
- Review scheduler.
- Mastery tracking.
- Theme and font presets.
- Basic portfolio artifact generation.

### Phase 3

- Google Fonts browser and downloader.[cite:52][cite:56][cite:58]
- Variable font controls.[cite:56][cite:58]
- OpenRouter model lab and task-specific routing.[cite:64][cite:76]
- Typographic art modes.
- Style recommendation engine.
- Public portfolio pages.
- Paid professional critique workflows.
- More advanced source credibility and coverage diagnostics.

## Acceptance Criteria

The product is ready for a strong MVP when:

- A user can enter a goal and receive editable mini-goals.
- The system can assemble a traceable syllabus from free public material using a visible sourcing hierarchy.
- The learner can read material sentence by sentence.
- The learner can ask or answer questions tied to specific passages or the syllabus itself.
- The system can schedule at least one future review based on performance.
- The user can meaningfully customize typography and theme without harming usability.
- The user can generate at least one portfolio artifact that shows real work, context, and learning evidence.[cite:66][cite:75]

## Product Statement

Garden should make the strongest learning behaviors the easiest behaviors: define a real goal, build a trustworthy syllabus, engage deeply with a sentence, recall before checking, return at the right time, and turn the resulting work into visible proof of capability.[cite:16][cite:21][cite:24][cite:34][cite:75]
