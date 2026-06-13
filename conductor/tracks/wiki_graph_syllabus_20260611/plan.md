# Implementation Plan - Wikipedia Topic Graph Syllabus Generator

This plan describes the sequential phases, tasks, and TDD verification steps required to implement the Wikipedia Topic Graph Syllabus Generator pipeline.

---

## Phase 1: Domain Entities, Schema, and Ports [checkpoint: acf08ed]

- [x] Task: Define the Syllabus domain types and SQLite schema mappings (19131d2)
    - [x] Write unit tests verifying Syllabus and SyllabusNode schema parsing and validations
    - [x] Implement the `Syllabus` and `SyllabusNode` entity types in `src/domain/entities/`
    - [x] Update Drizzle database schema in `src/infrastructure/db/schema.ts` to include the `syllabus_topics` table
    - [x] Generate Drizzle migrations and run database sync tests
- [x] Task: Define the MediaWiki client port interface (ae997fe)
    - [x] Write interface definition for `MediaWikiPort` in `src/application/ports/`
- [x] Task: Conductor - User Manual Verification 'Phase 1: Domain Entities, Schema, and Ports' (Protocol in workflow.md)

---

## Phase 2: Model Selection and Settings UI [checkpoint: bc31162]

- [x] Task: Implement model selection settings and wiring (ada863d)
    - [x] Write unit tests for SettingsPort and secureSettings model profile support
    - [x] Update `SettingsPort` interface and implement `modelProfile` setting in `secureSettings`
    - [x] Write tests confirming `makeOpenRouterAiPorts` uses the selected model profile
    - [x] Update `resolveAiPorts` and `makeOpenRouterAiPorts` to support the selected profile
- [x] Task: Refactor settings and wiring for arbitrary model ID and free-first selection (c2b75f1)
    - [x] Write unit tests for getModel/setModel settings and custom model overrides in ports
    - [x] Update `SettingsPort`, `secureSettings`, `resolveAiPorts`, and `makeOpenRouterAiPorts` to support dynamic model ID selection
- [x] Task: Add dynamic model fetching and fuzzy-search selector in Settings Screen (0e678c5)
    - [x] Write unit tests for dynamic model fetching and parsing from OpenRouter API
    - [x] Implement `fetchModels` in OpenRouterClient and wire it into the services container
    - [x] Implement the dynamic fetching, fuzzy-search input, and filtered list rendering in `src/app/settings.tsx`
- [x] Task: Conductor - User Manual Verification 'Phase 2: Model Selection and Settings UI' (Protocol in workflow.md) (bc31162)

---

## Phase 3: MediaWiki Adapter & API client [checkpoint: eb000e5]

- [x] Task: Implement Wikipedia API Adapter (30a8e48)
    - [x] Write mock and unit tests in `src/infrastructure/content/__tests__/mediawiki.test.ts` for search, category fetching, and link crawling
    - [x] Implement the HTTP Wikipedia client using native fetch in `src/infrastructure/content/mediawiki.ts`
- [x] Task: Conductor - User Manual Verification 'Phase 3: MediaWiki Adapter & API client' (Protocol in workflow.md) (eb000e5)

---

## Phase 4: Pipeline Core Algorithms (Graph Traversal & Ranking) [checkpoint: 37ee067]

- [x] Task: Implement Prompt Understanding and Wikipedia Resolution layers (7d37f75)
    - [x] Write unit tests for prompting and seed page resolution
    - [x] Implement the Prompt Understanding & Resolution services
- [x] Task: Implement Graph Traversal and Crawling (548878c)
    - [x] Write tests verifying category and link expansion logic with depth limits
    - [x] Implement BFS graph expansion logic in `src/domain/services/graph-expansion.ts`
- [x] Task: Implement Scoring, Pruning, and Clustering (f73fc30)
    - [x] Write tests confirming outline page matching, link centrality calculation, and page similarity pruning
    - [x] Implement ranking, disambiguation filtering, and topic clustering logic
- [x] Task: Implement Topological Sorting and Section Grouping (4de61d5)
    - [x] Write tests verifying cycle detection and topological ordering of nodes by prerequisites
    - [x] Implement the DAG assembly and section grouping logic ("Foundations", "Core Concepts", "Applications", "Advanced")
- [x] Task: Conductor - User Manual Verification 'Phase 4: Pipeline Core Algorithms (Graph Traversal & Ranking)' (Protocol in workflow.md) (37ee067)


---

## Phase 5: Use Cases and Application Layer Integration [checkpoint: 7cdcce2]

- [x] Task: Create GenerateSyllabusPipeline use case (05771d1)
    - [x] Write integration tests for the full pipeline orchestration use case
    - [x] Implement the `generateSyllabusPipeline` use case in `src/application/usecases/`
- [x] Task: Create SaveSyllabus use case (dd5a8cc)
    - [x] Write tests for saving the syllabus topics to the database
    - [x] Implement `saveSyllabus` use case mapping DAG nodes to `syllabus_topics` table entries
- [x] Task: Conductor - User Manual Verification 'Phase 5: Use Cases and Application Layer Integration' (Protocol in workflow.md) (7cdcce2)

---

## Phase 6: UI Presentation Layer

- [x] Task: Implement Syllabus Generation UI components (7e1ccfc)
    - [x] Write component tests for syllabus preview and section layout
    - [x] Create `SyllabusPreview` component in `src/presentation/components/`
- [~] Task: Integrate Syllabus Generator in Plot Screen
    - [ ] Add the "Generate Syllabus" flow to `src/app/plot/[goalId].tsx`, showing progress, preview modal, and save action
- [ ] Task: Conductor - User Manual Verification 'Phase 6: UI Presentation Layer' (Protocol in workflow.md)
