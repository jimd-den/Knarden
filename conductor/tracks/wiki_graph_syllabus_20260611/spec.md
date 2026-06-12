# Specification - Wikipedia Topic Graph Syllabus Generator Pipeline

This specification describes the requirements and technical details for implementing the Wikipedia Topic Graph Syllabus Generator pipeline in Knarden.

## 1. Overview
The goal of this track is to build an algorithmic pipeline that turns a user's prompt (e.g., "Machine Learning") into a structured, hierarchical syllabus. The system resolves the prompt to a set of canonical seed pages on Wikipedia, crawls their outgoing links and categories to build a local concept graph, scores and clusters pages, topologically sorts them by prerequisite relations, and outputs an ordered Directed Acyclic Graph (DAG) representing the learning path.

---

## 2. Requirements

### 2.1 Core Pipeline Phases
1.  **Prompt Understanding Layer:** Accept the user's prompt, normalize it, and extract the high-level target domains.
2.  **Wikipedia Resolution Layer:** Call the Wikipedia Search API to resolve the extracted domains to canonical Wikipedia article titles (seed pages).
3.  **Topic Graph Expansion Layer:** Retrieve categories, links, and category members for the seed pages (breadth-first traversal up to depth 2) to build a candidate graph.
4.  **Ranking and Pruning Layer:** 
    *   Compute importance scores based on link centrality, category proximity, and presence in official Wikipedia "Outline of X" contents.
    *   Filter out disambiguation pages, noisy category directories, stub pages, and concepts semantically distant from the prompt.
    *   Cluster similar/duplicate topics into singular nodes to prevent conceptual clutter.
5.  **Syllabus Assembly Layer:**
    *   Group topics into 4 logical phases: "Foundations", "Core Concepts", "Applications", and "Advanced Topics".
    *   Analyze link directions in the local subgraph to determine prerequisite constraints and perform topological sorting to determine the suggested study order.
    *   Ensure there are no cycles in the resulting DAG.

### 2.2 Ingesting into Workspace
*   Once a syllabus DAG is approved, the system should allow the user to save it.
*   For each node in the DAG, a corresponding `SyllabusTopic` database entity is created under the user's Goal, showing its description, suggested order, role (prerequisite, core, optional, reference), and linked Wikipedia page URL.

---

## 3. Data Schema & Contracts

### 3.1 MediaWiki API Contracts
We will query Wikipedia's standard action API (`en.wikipedia.org/w/api.php`):
*   `list=search`: Find canonical pages for search terms.
*   `prop=categories`: Fetch categories for current page to check for disambiguations and parent concepts.
*   `prop=links`: Fetch outgoing links.
*   `list=categorymembers`: Fetch pages belonging to category.

### 3.2 Database Scheme updates
*   `syllabus_topics` table matching the entity outline:
    *   `id`: Primary key text.
    *   `goalId`: Foreign key to `goals`.
    *   `title`: Text.
    *   `description`: Text.
    *   `ord`: Integer (order).
    *   `role`: Text (enum: 'prerequisite', 'core', 'optional', 'reference').
    *   `wikipediaTitle`: Text (canonical page title).
    *   `sourceId`: Nullable text referencing `sources` table.

---

## 4. UI/UX Changes
*   Add a "Generate Syllabus via Wikipedia Graph" button on `PlotScreen`.
*   Show a progress indicator explaining which pipeline layer is currently processing.
*   Render the resulting syllabus outline visually as a structured tree or group of sections (e.g. Foundations vs. Core) before persisting, allowing the user to select and approve it.
