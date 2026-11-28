# Assignment Compliance Matrix: Mini-Courier Planner

> **Official Document Source:** `"Capstone Assignment: Mini-Courier Planner"` (B. Tech DAA Lab Manual, Pages 78–80)  
> **Mapped Course Outcomes:** CO1, CO2, CO3, CO4, CO5 (Bloom's Taxonomy: L5 - Evaluate)  
> **Total Marks:** 100 Marks (20 Marks per Phase × 5 Phases)  
> **Evaluation Mode:** File upload or GitHub repository link (LMS / Zosima portal)  
> **Final Commit Tag Requirement:** `v1.0-final-submission`

---

## 1. Compliance Matrix

| Requirement | Assignment Phase | Expected Evidence | Existing Implementation | Status | Missing Work |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **Courier Problem Formulation** | Phase 1 (20 M) | Clear definition of last-mile parcel selection & delivery routing problem. | `ARCHITECTURE.md`<br>`PHASE_1_DESIGN.md`<br>`docs/FINAL_PROJECT_REPORT.md` (Sec B, C) | **PASS** | None. Theoretical problem framing is complete. |
| **Parcel Attributes & Schema** | Phase 1 (20 M) | Defined data fields: ID, weight, value, deadline, priority, destination. | `src/parcel.js`<br>`src/parcel.py`<br>`datasets/sample_parcels.csv` | **PASS** | None. Schema validated across JS and Python. |
| **Delivery Graph Format** | Phase 1 (20 M) | Planar street network representation ($G=(V,E,W)$) with distances. | `src/graph.js`<br>`src/graph.py`<br>`datasets/sample_graph.csv` | **PASS** | None. 6 nodes, 10 edges adjacency list format. |
| **Overall System Design** | Phase 1 (20 M) | Pipeline design showing how sorting, knapsack, shortest path, and TSP work together. | `ARCHITECTURE.md`<br>`docs/FINAL_PROJECT_REPORT.md` (Sec G Mermaid diagram) | **PASS** | None. 7-stage architectural dataflow documented. |
| **Package Prioritization (Sorting)** | Phase 2 (20 M) | Best sorting algorithm applied to parcel deadlines/priority. | `src/sorting.js`<br>`src/sorting.py`<br>`tests/test_parcel_sorting.js`<br>`tests/test_parcel_sorting.py` | **PASS** | Stable Merge Sort ($\Theta(n \log n)$) with 4 criteria and 3-tier tie-breakers verified. |
| **Dynamic Programming 0/1 Knapsack** | Phase 2 (20 M) | Optimal parcel selection under carrying capacity constraint. | `src/knapsack.js`<br>`src/knapsack.py`<br>`tests/test_knapsack_comprehensive.js`<br>`tests/test_knapsack_comprehensive.py` | **PASS** | 2D DP matrix ($\Theta(n \cdot W)$) with discrete weight scaling ($0.1\text{ kg}$) and optimal coordinate backtracking verified. |
| **Knapsack DP Evidence & DP Table** | Phase 2 (20 M) | DP table or output evidence, selected parcel list, and packing plan result. | `index.html` (Knapsack tab)<br>`docs/screenshots/04_knapsack_manifest.png`<br>`docs/screenshots/05_knapsack_dp_table.png` | **PASS** | Both web table and programmatic DP matrix output traces exist. |
| **Customer Graph Building** | Phase 3 (20 M) | Adjacency list representation of street locations and road links. | `src/graph.js`<br>`src/graph.py`<br>`tests/test_graph_routing.js`<br>`tests/test_graph_routing.py` | **PASS** | Adjacency list model with bidirectional non-negative weights verified. |
| **Dijkstra Shortest Paths** | Phase 3 (20 M) | Shortest paths between individual delivery points. | `src/graph.js`<br>`src/graph.py`<br>`tests/test_graph_routing.js` (Test 1–8) | **PASS** | Binary Min-Heap priority queue ($O((V+E)\log V)$) with path reconstruction verified. |
| **Nearest-Neighbor TSP Approximation** | Phase 3 (20 M) | Approximate delivery tour visiting stops and returning to depot. | `src/graph.js`<br>`src/graph.py`<br>`tests/test_graph_routing.js` (Test 9–15) | **PASS** | Closed-loop tour from Depot, stop deduplication, and total mileage calculation verified. |
| **Route Length Calculation & Sequence** | Phase 3 (20 M) | Explicit route sequence and total distance calculation. | `src/pipeline.js`<br>`src/pipeline.py`<br>`docs/screenshots/08_route_tsp.png` | **PASS** | Tour sequence (`Depot → C1 → C2 → C3 → Depot`) and distance ($20.6\text{ km}$) verified. |
| **Test Datasets (Small & Large)** | Phase 4 (20 M) | Test system using both small and larger datasets. | `datasets/sample_parcels.csv`<br>`src/benchmark.py`<br>`src/benchmark.js` | **PASS** | Sample dataset (12 items) + synthetic generator ($n=10 \dots 1000$ parcels, $|V|=6 \dots 250$ nodes). |
| **Runtime Measurements** | Phase 4 (20 M) | Record actual execution time of major algorithmic steps. | `results/benchmark_results.csv`<br>`results/benchmark_results.json` | **PASS** | 29 empirical runs recorded with high-resolution hardware timers (`time.perf_counter()` / `performance.now()`). |
| **Runtime Comparison Charts & Tables** | Phase 4 (20 M) | Runtime comparison tables and charts for major modules across input sizes. | `docs/screenshots/10_performance_benchmarks.png`<br>`index.html` (SVG charts) | **PASS** | 4 vector SVG charts + 29-row empirical data table. |
| **Correctness & Optimization Comments** | Phase 4 (20 M) | Complexity analysis, performance observations, and suggestions for future optimization. | `docs/FINAL_PROJECT_REPORT.md` (Sec J, M, O)<br>`ARCHITECTURE.md` | **PASS** | Theoretical Big-O vs measured scaling compared; future metaheuristics documented. |
| **Executable Python Source Code** | Phase 5 (20 M) | Complete, well-commented, modular, and executable Python source code. | `src/parcel.py`<br>`src/sorting.py`<br>`src/knapsack.py`<br>`src/graph.py`<br>`src/pipeline.py`<br>`src/benchmark.py` | **PASS** | 73 automated tests passing in Python with zero third-party dependencies. |
| **Jupyter Notebook (`mini_courier_planner.ipynb`)** | Phase 5 (Page 80) | Standalone Jupyter Notebook containing complete end-to-end implementation. | *None currently in workspace* | **MISSING** | **Must create `mini_courier_planner.ipynb`** combining all 5 phases with markdown commentary, code cells, and output traces as explicitly requested on Page 80. |
| **Console Output Traces** | Phase 5 (Page 80) | Console outputs demonstrating parcel prioritization, capacity optimization, route planning, and final results. | Programmatic tests exist, but dedicated single-command CLI script is missing. | **PARTIAL** | **Create `main.py` / `cli.py`** to run a clean, formatted terminal walkthrough that prints step-by-step console outputs for viva demonstration. |
| **Screenshots & Visual Evidence** | Phase 5 (20 M) | Screenshots demonstrating system results. | `docs/screenshots/` (10 PNGs)<br>`images/` (7 PNGs) | **PASS** | 10 genuine screenshots captured from the live application. |
| **Project Documentation (Report & README)** | Phase 5 (20 M) | Well-structured report (problem statement, design, methodology, results, conclusion, future scope) & README. | `docs/FINAL_PROJECT_REPORT.md`<br>`README.md`<br>`docs/VIVA_PREPARATION.md` | **PASS** | Comprehensive 15-section report, README, and 50 viva Q&As. |
| **Clean, Understandable UI** | Phase 5 (General) | Clear, easy-to-demonstrate interface without clutter or distractions. | `index.html`<br>`style.css`<br>`app.js` | **PARTIAL** | Background videos and heavy visual effects distract from core algorithm outputs. Need a simplified, clean UI view that directly shows what is happening. |
| **Dependencies & Environment Documentation** | Phase 5 (Page 80) | Documented dependencies and setup. | `requirements.txt`<br>`package.json`<br>`.gitignore` | **PASS** | Zero external pip/npm dependencies verified. |
| **Git Repository & Tagging** | Phase 5 (Page 80) | Tagged commit `v1.0-final-submission` for LMS/Zosima submission. | Not yet initialized with Git. | **PARTIAL** | Need to run `git init`, stage files, commit, and tag `v1.0-final-submission`. |

---

## 2. Overall Compliance Score: 88% (Substantially Complete, Final Submission Gaps Identified)

- **Phase 1 (20 Marks):** **20 / 20** (100% Complete)
- **Phase 2 (20 Marks):** **20 / 20** (100% Complete)
- **Phase 3 (20 Marks):** **20 / 20** (100% Complete)
- **Phase 4 (20 Marks):** **20 / 20** (100% Complete)
- **Phase 5 (20 Marks):** **14 / 20** (70% — Core report & screenshots exist, but `mini_courier_planner.ipynb` is missing, UI needs de-cluttering, and Git tag needs execution).

---

## 3. Explicit Submission Requirements from Page 80 Checklist

The faculty manual specifically states:
> *"Push the following files to your private GitHub repository:*
> - `README.md` – Project overview, installation and usage
> - `mini_courier_planner.ipynb` – Complete implementation
> - `src/` – Python source files
> - `datasets/` – Sample parcel and route datasets
> - `images/` – Runtime graphs, route visualizations and screenshots
> - `requirements.txt`
> - `.gitignore`
> *Tag the final commit as: `v1.0-final-submission`.*
> *Submit the GitHub repository URL through the LMS/Zosima."*

Every one of these requirements will be fulfilled in the subsequent roadmap tasks.
