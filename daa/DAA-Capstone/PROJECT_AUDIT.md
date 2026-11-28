# Project Audit: Mini Courier Planner

**Date:** October 2026  
**Project:** Mini Courier Planner (DAA Capstone Project)  
**Evaluation Target:** University DAA Laboratory Assessment  

---

## 1. Executive Summary

The **Mini Courier Planner** is an algorithmic decision-support tool addressing the **last-mile courier logistics problem**. The application combines discrete resource optimization and spatial graph pathfinding to maximize courier revenue under vehicle payload capacity constraints while adhering to delivery deadlines and SLA priorities.

This audit reviews the codebase state prior to the interface redesign and foundation hardening, identifying preserved assets, core algorithm implementations, existing deficiencies, and the structured roadmap for upcoming phases.

---

## 2. Inventory of Existing Project Assets

### 2.1 File & Directory Layout
```text
mini_courier_planner/
├── assets/
│   └── background/
│       ├── background1.mp4     # Verified: 60-FPS delivery road video 1 (11.98 MB)
│       └── background2.mp4     # Verified: 60-FPS delivery road video 2 (1.92 MB)
├── datasets/
│   ├── sample_parcels.csv      # Verified: 12 candidate parcels with weight, value, deadline, priority, destination
│   └── sample_graph.csv        # Verified: Planar delivery road network edges (Depot, C1-C5, 10 edges)
├── images/                     # Architecture diagrams and verification screenshots from Phase 1 & 2
├── src/
│   ├── sorting.js              # JavaScript Merge Sort with 4-tier tie-breaking
│   ├── sorting.py              # Python implementation of Merge Sort
│   ├── knapsack.js             # JavaScript 2D Dynamic Programming 0/1 Knapsack optimizer & backtracking
│   ├── knapsack.py             # Python implementation of 0/1 Knapsack optimizer
│   └── graph.js                # Adjacency list representation of road network G = (V, E, W)
├── tests/
│   ├── test_phase2.js          # Node.js automated test suite (13 unit tests)
│   └── test_phase2.py          # Python automated test suite (11 unit tests)
├── dev-server.js               # Node.js HTTP dev server with HTTP 206 Byte Range streaming
├── package.json                # Project configuration and test/dev scripts
├── index.html                  # Main application interface
├── style.css                   # Interface stylesheet
└── app.js                      # Application state controller and DOM binding
```

### 2.2 Background Videos Assessment
- **Location:** `assets/background/background1.mp4` (11,989,450 bytes) and `assets/background/background2.mp4` (1,922,158 bytes).
- **Status:** Both files exist and are intact.
- **Server Support:** `dev-server.js` implements RFC 7233 HTTP 206 Partial Content range requests, ensuring smooth video decoding with zero buffering stalls.
- **Playback Protocol:** Configured for muted, sequential crossfade loop (Video 1 → Video 2 → Video 1).

---

## 3. Algorithmic State Analysis

| Algorithm | Paradigm | File | Status | Verification |
| :--- | :--- | :--- | :--- | :--- |
| **Parcel Prioritization** | Divide & Conquer (Merge Sort) | `src/sorting.js`<br>`src/sorting.py` | **Implemented** | 6 tests passed in Node.js, 4 in Python. Deterministic tie-breaking verified (`Priority DESC → Deadline ASC → Value DESC → ID ASC`). |
| **Payload Optimization** | Dynamic Programming (0/1 Knapsack) | `src/knapsack.js`<br>`src/knapsack.py` | **Implemented** | 7 tests passed in Node.js, 7 in Python. 2D DP matrix generation and exact backtracking verified. |
| **Delivery Road Network** | Adjacency List $G=(V, E, W)$ | `src/graph.js`<br>`datasets/sample_graph.csv` | **Implemented** | Planar sparse topology (6 nodes, 10 weighted edges, non-negative distances). |
| **Shortest Path** | Greedy Min-Heap (Dijkstra) | Planned (`src/dijkstra.js`) | **Planned (Phase 3)** | Graph modeled; algorithm implementation scheduled for Phase 3. |
| **Route Sequencing** | Greedy Approximation (TSP) | Planned (`src/tsp.js`) | **Planned (Phase 3)** | Formulation defined; implementation scheduled for Phase 3. |
| **Scalability Benchmarking** | Empirical Profiling | Planned (`tests/benchmark.js`) | **Planned (Phase 4)** | Execution instrumentation scheduled for Phase 4. |

---

## 4. Identified Interface Issues & Required Redesign

Prior to this update, the application suffered from stylistic and organizational issues unsuited for a formal academic evaluation:

1. **Childish & Distracting Elements:**
   - Excessive decorative emojis across all headings, buttons, and navigation elements.
   - Overly saturated neon glow filters and intense cyan drop-shadows that compromised visual ergonomics.
   - Fake loading screens (`setTimeout` progress simulations in sorting, knapsack, and demonstration modes) that introduced artificial delays for algorithms that compute in under 1 millisecond.
   - Gimmick features such as "Ambient Focus Mode" (a screensaver that hid all data).

2. **Incomplete & Non-Standard Navigation:**
   - Navigation did not match the eight required evaluation sections (`Dashboard`, `Parcels`, `Sorting`, `Knapsack Optimizer`, `Delivery Graph`, `Route Planner`, `Performance`, `Documentation`).
   - Unimplemented phases were either merged confusingly or lacked dedicated architectural placeholders explaining upcoming work.

3. **Background Video Readability:**
   - Overlay translucency was insufficiently dark in data-dense sections, creating visual competition with numerical tables and matrices.

---

## 5. Proposed Architectural & Visual Changes

1. **Design System Normalization:**
   - Palette: Restrained dark navy and charcoal foundation (`#0B0F19`, `#111827`, `#1E293B`) with subtle slate borders (`#334155`) and focused royal blue accents (`#3B82F6`, `#60A5FA`).
   - Typography: Clean sans-serif hierarchy (`Outfit` / `Inter`) paired with `JetBrains Mono` for code, parcel IDs, and matrix subproblem states.
   - Elimination of all emojis in favor of crisp SVG vector icons and clear typography.
   - Elimination of all artificial loading delays: Instant calculation and deterministic rendering.

2. **Standard 8-Section Navigation:**
   - **Dashboard:** Assignment overview, problem statement, truthful 5-phase status, planned 6-stage pipeline, quick jump links.
   - **Parcels:** Complete dataset CRUD table, CSV reloader, and candidate weight vs. vehicle capacity budget tracker.
   - **Sorting:** Interactive Merge Sort comparator with 4-tier tie-breaking, before/after comparison tables, and transition traces.
   - **Knapsack Optimizer:** 2D DP matrix view, capacity slider, utilization gauge, packing manifest, and per-parcel mathematical explanations.
   - **Delivery Graph:** Interactive SVG street network map, adjacency list viewer, and node connection inspector.
   - **Route Planner (Phase 3 Planned):** Formal mathematical formulation, pseudocode, and pipeline input/output contract for Dijkstra and Nearest-Neighbor TSP.
   - **Performance (Phase 4 Planned):** Theoretical complexity matrix and planned empirical benchmarking harness.
   - **Documentation:** System architecture, running instructions, and embedded Viva defense rationales.

3. **Background Video Enhancements:**
   - Maintain dual sequential 60-FPS loop (Video 1 → Video 2) with active/inactive pause management.
   - Deepen dark overlay (`rgba(11, 15, 25, 0.90)` to `0.94`) so data tables, matrices, and forms have outstanding contrast.
   - Provide clean, unobtrusive video controls (Play/Pause, Video 1/2 switch) in the header.
   - Ensure graceful fallback to a solid dark navy background if video playback is unsupported or disabled.

---

## 6. Verification Plan

- Run Node.js test suite (`node tests/test_phase2.js`) to confirm zero regressions in sorting and knapsack algorithms.
- Run Python test suite (`python tests/test_phase2.py`) to confirm dual-language correctness.
- Test server startup and HTTP 206 streaming via `dev-server.js`.
- Test responsive viewports (Desktop 1440px, Tablet 768px, Mobile 375px) using browser subagent/Playwright.
- Verify that every button and form control operates cleanly without console errors.
