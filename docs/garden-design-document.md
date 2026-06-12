# Garden Visual Design Document

## Purpose

This document defines the visual, interaction, customization, and portfolio presentation system for a goal-driven reading and study application built around a garden metaphor. The product is designed to reduce friction around valuable learning actions while supporting autonomy, competence, and continued return through meaningful progress rather than shallow gamification.[cite:35][cite:38][cite:44]

The visual system should make the core loop of reading, questioning, answering, reviewing, and showcasing work feel inviting, immediate, and rewarding. Every design choice should help the learner start quickly, stay oriented, show their thinking, and convert study into visible evidence of skill.[cite:21][cite:24][cite:34][cite:75]

## Design Thesis

The interface should feel like a customizable study instrument and portfolio studio: calm by default, expressive when invited, and flexible enough to adapt to different cognitive styles and career goals. Choice matters because autonomy is a core driver of intrinsic motivation in learning contexts.[cite:35][cite:55]

The design must balance four forces:

- Low friction: core actions must be easy to begin and easy to repeat.[cite:34][cite:37]
- High clarity: the reader must immediately understand what to do next and why it matters.[cite:35][cite:38]
- High agency: users should be able to shape typography, color, motion, and AI behavior without breaking readability or comprehension.[cite:35][cite:44]
- High proof: the system should turn effort, process, and outputs into portfolio-grade artifacts that demonstrate skill to employers or collaborators.[cite:66][cite:69][cite:75]

## Emotional Goals

The interface should produce the following emotional sequence:

1. Relief — “I can start.”
2. Orientation — “I know what this goal is and what to do next.”
3. Momentum — “This is easy to continue.”
4. Competence — “I am remembering more than I thought.”
5. Pride — “I am building real evidence of what I know.”
6. Confidence — “I can show this work to other people.”

This emotional arc aligns with autonomy- and competence-supportive learning environments, which are associated with stronger intrinsic motivation.[cite:35][cite:38][cite:44]

## Metaphor System

The garden metaphor must map directly to real learning actions. It should never exist as decoration alone.

| Garden element | Product meaning |
|---|---|
| Seed | A long-term user goal |
| Plot | A mini-goal or study area |
| Trellis | The syllabus structure |
| Plant | A source, concept cluster, or lesson |
| Watering | Reading, note-taking, and reframing |
| Pruning | Simplifying, correcting, or refining understanding |
| Bloom | Strong recall and concept fluency |
| Harvest | Transfer into real-world use |
| Herbarium or showcase wall | Portfolio evidence collected from the learning journey |

The metaphor must increase legibility of progress. If a garden element obscures function, function wins.

## Core Visual Principles

### One primary action per surface

Each screen should foreground one dominant action. The system should behave like a well-designed tool, not a dashboard competing for attention, because behavior is more likely when the prompt is obvious and the action feels easy to perform.[cite:34][cite:37]

### Meaningful calm

Default visual tone should be warm, quiet, and focused. The product should feel alive without feeling noisy; motion, accent color, and typographic play are used to guide attention rather than simulate entertainment.

### Stable structure, flexible presentation

The learning model remains stable while the presentation layer becomes user-configurable. This gives the product terminal-like flexibility without sacrificing usability.

### Readability before spectacle

Typographic art, animation, and expressive layout are welcome only when the sentence remains legible quickly and the idea stays easier to understand, not harder.

### Process becomes proof

The learner’s work should be visible as a dignified trail of thought: goals, notes, questions, rewrites, answers, feedback, revisions, and reflections can become portfolio material. Employers often respond better to portfolios that show process, decision-making, outcomes, and role clarity rather than finished outputs alone.[cite:66][cite:69][cite:72][cite:75]

## Customization Strategy

Customization is not an afterthought. It is part of the motivational model because user choice supports autonomy.[cite:35][cite:55]

The application should support four layers of customization:

### Theme layer

- Light and dark mode.
- User-selected accent colors.
- Theme mood presets such as parchment, forest, midnight, clay, ocean, and studio.
- Adjustable contrast level.
- Per-goal theme overrides.

### Typography layer

- Font family selection.
- Font pairing for passage text, headings, emphasis text, and portfolio headings.
- Font size, line height, line width, and paragraph density.
- Variable font axis controls where supported, including weight and width via Google Fonts variable font support.[cite:56][cite:58]
- Sentence emphasis strength and keyword styling.

### Motion layer

- Motion off.
- Minimal motion.
- Soft kinetic motion.
- Expressive motion.
- Experimental motion.
- Independent controls for sentence entry, scroll transitions, recall reveal, and success confirmation.

### Portfolio layer

- Public showcase theme.
- Professional versus expressive presentation styles.
- Artifact visibility controls.
- Reflection card layouts.
- Mentor critique display mode.

## Theme and Color System

Users should be able to choose colors, but the system should generate a coherent token set rather than exposing raw unbounded styling.

### Token categories

- Background.
- Surface.
- Elevated surface.
- Primary text.
- Secondary text.
- Accent.
- Question state.
- Recall state.
- Review state.
- Success and warning states.
- Portfolio proof state.
- Mentor feedback state.

### Color rules

- The current sentence must always dominate visually.
- Passage text must always meet accessible contrast thresholds.
- Accent colors are for emphasis, state, and direction rather than constant saturation.
- Experimental palettes must still preserve legibility.
- The user can save color presets and assign them per goal or reading environment.
- Public portfolio pages should default to cleaner, more restrained palettes than experimental reading modes.[cite:75]

## Typography System

Typography is the core interactive material of the product, not merely decoration. Because the reading experience is sentence-centric, the type system has to provide both clarity and expressive engagement.

### Typography goals

- Prevent boredom through variation.
- Prevent overwhelm through structure and limits.
- Allow users to discover which styles increase their attention and enjoyment.
- Keep long-form reading sustainable.
- Allow portfolio outputs to communicate thoughtfulness and seriousness to external reviewers.[cite:66][cite:75]

### Typography roles

- Passage font: the main reading font.
- Heading font: used for section titles, plot labels, and structure.
- Emphasis font or treatment: used for key terms, contrast words, or dramatic moments.
- Utility font: used in controls, metadata, and small labels.
- Portfolio presentation font: used on public-facing artifacts and case-study style pages.

### Sentence presentation modes

| Mode | Description | Use case |
|---|---|---|
| Plain | Book-like, stable, low-noise reading | Deep focus, long sessions |
| Guided | Mild emphasis on key words and structure | Most users, default mode |
| Kinetic | Subtle entrance and pacing animation | Attention support without overload |
| Expressive | Stronger hierarchy, emphasis, and pacing | Shorter sessions, high engagement |
| Typographic art | Controlled experimental rendering and layout variation | User-selected novelty and stylistic motivation |
| Randomized art | Safe-random sentence styling within user-defined bounds | Users who enjoy visual novelty |

### Safe-random typography rules

Randomization must be bounded.

- Semantic order cannot change.
- The sentence must remain legible in under one second.
- Excessive rotation, fragmentation, overlap, or flashing is forbidden.
- Decorative variance must decay after repeated use to avoid fatigue.
- Users can cap surprise frequency, emphasis intensity, and motion intensity.

## Font System

Users should be able to browse and use Google Fonts, including variable fonts, because Google Fonts supports variable fonts through the CSS API and also offers downloadable font files for local use.[cite:52][cite:56][cite:58]

### Built-in curated library

Ship with a curated starter set of fonts in four buckets:

- Reading serif.
- Reading sans.
- Humanist or warm sans.
- Expressive display.

The goal is to make first-run setup strong without requiring configuration.

### User-added Google Fonts

The application should allow users to:

- Search the Google Fonts catalog.
- Filter by serif, sans, monospace, display, handwriting, and variable font support.[cite:56][cite:58]
- Preview any font on a live sentence.
- Download the selected font into the app’s font library for reuse.[cite:52][cite:57]
- Save font pairings as named presets.
- Assign different fonts to passage, headings, expressive emphasis, and public portfolio pages.

### Font safety system

- Decorative fonts cannot become the default passage font without preview confirmation.
- Fonts are labeled as body-safe, display-only, or experimental.
- The app warns when a selected font may reduce sustained readability.
- The user can revert instantly to a safe typography preset.

## Motion Design

Motion should support pacing, attention, and emotional feedback. It should never feel like a delay tax.

### Motion principles

- Motion guides focus.
- Motion confirms progress.
- Motion softens transitions.
- Motion never blocks comprehension.
- Public portfolio views use more restrained motion than the reading environment unless the user explicitly chooses an expressive showcase style.

### Motion categories

- Sentence entry.
- Sentence exit.
- Scroll-linked progression.
- Keyword emphasis.
- Reframe panel opening.
- Answer feedback reveal.
- Garden growth response.
- Portfolio artifact reveal.
- Mentor annotation reveal.

### Motion safety rules

- Reduced motion preferences must override expressive settings.
- Users can skip or reduce animation at any time.
- Fast readers must not be forced to wait for animation to complete.
- Recall and answer flows should favor clarity over spectacle.

## Layout System

The interface should use a small number of spatial archetypes so the product stays learnable even as the visuals become flexible.

### Primary layouts

- Garden layout: overview of goals and plots.
- Plot layout: mini-goals, syllabus, and source structure.
- Passage layout: sentence-first reading view.
- Recall layout: one-question-at-a-time answering view.
- Studio layout: settings, type lab, and theme design tools.
- Portfolio layout: public or shareable case-study style presentation of learning artifacts.[cite:66][cite:72][cite:75]
- Mentor layout: structured critique and commentary thread with compensation and scope controls.

### Layout principles

- The sentence occupies the visual center of gravity in passage mode.
- Secondary actions stay nearby but visually quiet.
- Review screens prioritize answer space and feedback clarity.
- Home and overview screens should resume the most important pending action immediately.
- Portfolio pages should foreground proof, reflection, and outcomes rather than raw activity logs.[cite:66][cite:75]

## Core Screens

### Garden screen

Purpose: orient the learner and present goals as living plots.

Requirements:

- One-tap resume for the most useful next action.
- Visible state for each goal: planted, growing, reviewing, stalled, or ready to harvest.
- Minimal metrics above the fold.
- Empty state that invites immediate goal entry.

### Plot screen

Purpose: fuse syllabus, notebook, and progress structure.

Requirements:

- Show mini-goals as editable study sections.
- Show sources as structured, sequenced learning material.
- Surface weak areas without punitive language.
- Keep current path and next action visible at all times.

### Passage screen

Purpose: make the act of reading sentence by sentence satisfying and sticky.

Requirements:

- The sentence is the dominant element.
- Quick actions: note, ask, reframe, save, and style switch.
- Reframing options such as simplify, analogize, unpack jargon, connect to goal, and test me.
- Inline attachment of notes and questions without losing reading position.
- Support expressive type and animation modes under guardrails.

### Recall screen

Purpose: make retrieval practice feel direct and rewarding.

Retrieval practice improves memory when learners actively bring information to mind from memory, and spacing review over time improves retention compared with massed review.[cite:15][cite:16][cite:21][cite:24]

Requirements:

- Hide or dim the source before answering.
- Show one question at a time.
- Provide generous answer space.
- Reveal feedback in layers: what was right, what was missing, and what to revisit.
- Route seamlessly into the next review action.

### Studio screen

Purpose: give users terminal-like control over the reading environment.

Requirements:

- Theme studio for colors and mood.
- Type lab for font selection, pairing, variable axis tuning, and live sentence preview.[cite:56][cite:58]
- Motion lab for animation and pacing settings.
- Model lab for choosing AI profiles and providers per task when permitted by the product plan.[cite:64][cite:76]
- Preset manager for saving and assigning reading styles.

### Portfolio screen

Purpose: turn the learning journey into a public- or employer-facing body of evidence.

Requirements:

- Showcase goals, mini-goals, reading artifacts, rewritten sections, answers, reflections, and completed outputs.
- Present progress as a case study rather than a raw log.[cite:66][cite:72][cite:75]
- Allow privacy controls at the artifact level.
- Show user role, methods, tools, and reasoning in a clean professional format.[cite:69][cite:75]
- Support both shareable public pages and exportable presentation formats.

### Mentor critique screen

Purpose: allow qualified professionals to review a learner’s work and provide targeted feedback.

Requirements:

- Structured critique requests with scope, field, rate, and turnaround.
- Threaded commentary tied to portfolio artifacts or syllabus sections.
- Clear labeling of critique source and reviewer expertise.
- Distinction between AI feedback and human professional feedback.

## Behavioral UX Rules

The product should use behavioral design to strengthen valuable actions rather than to trap attention. According to the Fogg Behavior Model, behavior happens when motivation, ability, and a prompt converge, which makes friction reduction and clear prompting central design concerns.[cite:34][cite:37]

### Encouraged patterns

- Tiny starts such as “read one sentence” or “answer one question.”
- Immediate progress visibility after action.
- Contextual prompts that appear when a concept is due or a goal is stalled.
- Competence feedback that is specific rather than generic.
- User choice over study mode, question mode, visual mode, and portfolio visibility.

### Forbidden patterns

- Streak anxiety.
- Fear-based retention copy.
- Variable rewards disconnected from learning.
- Excessive notification pressure.
- Forced visual adaptation without user consent.
- Inflated portfolio claims that hide the actual level of evidence.

## Accessibility and Readability

Accessibility is a product requirement, not a fallback mode.

- Support reduced motion.
- Enforce contrast for all passage text.
- Ensure adjustable text size and line length.
- Provide safe defaults and instant reset.
- Maintain keyboard and screen-reader compatibility where relevant.
- Keep experimental typography behind explicit user choice.
- Make public portfolio outputs readable and self-explanatory to non-technical reviewers.[cite:66][cite:75]

## Tone and Microcopy

The interface should sound invitational, precise, and respectful.

Preferred phrasing:

- Plant a goal.
- Strengthen this concept.
- Reframe this sentence.
- Test your memory.
- Continue growing.
- Show your work.
- Request critique.
- You remembered the main idea.

Avoid:

- Level up.
- Earn rewards.
- Don’t break your streak.
- Crush today’s challenge.
- Keep the streak alive.

## Success Criteria

The visual system succeeds when:

- Users can start reading or answering with almost no friction.[cite:34][cite:37]
- The sentence-level interface feels alive without becoming noisy.
- Readers can discover a presentation style that sustains engagement.
- The garden metaphor clarifies mastery rather than decorating it.
- Expressive settings increase delight without reducing comprehension.
- Customization supports autonomy and personal ownership of the learning environment.[cite:35][cite:44][cite:55]
- The portfolio output reads as serious evidence of skill, process, and effort to outside reviewers.[cite:66][cite:69][cite:75]

## Design Manifesto

Design for irresistible learning by removing friction, revealing growth, and making every small act of understanding feel worth repeating. Then turn that understanding into visible proof of capability.[cite:34][cite:35][cite:75]
