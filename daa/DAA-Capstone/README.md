# Mini Courier Planner

> **Design & Analysis of Algorithms (DAA) Capstone Project**  
> **Evaluation Phase:** Final Capstone Completion (Phases 1–5 Complete)  
> **Status:** All Phases Verified • 152 Automated Unit Tests (100% Pass) • End-to-End Workflows Validated  

---

## 1. Project Overview

The **Mini Courier Planner** is an algorithmic decision-support tool designed for **last-mile courier logistics optimization**. Last-mile delivery presents two computationally challenging algorithmic problems:

1. **Discrete Resource Allocation (The 0/1 Knapsack Problem):** Selecting the highest-value subset of candidate parcels to load into a delivery vehicle without exceeding its payload weight capacity limit $W$.
2. **Spatial Route Optimization (Shortest Paths & TSP):** Calculating turn-by-turn shortest paths across a planar road network and sequencing deliveries into a closed-loop tour that minimizes travel distance and fuel expenditure.

The system integrates four foundational algorithmic paradigms into a cohesive 7-stage end-to-end delivery pipeline.

---

## 2. Algorithmic Pipeline & Phase Status

```text
┌────────────────────────┐
│      Parcel Input      │ (Weight, Value, Deadline, SLA Priority, Destination)
└───────────┬────────────┘
            ↓
┌────────────────────────┐
│    Priority Sorting    │ Divide & Conquer (Merge Sort): O(n log n)
│      IMPLEMENTED       │ Hierarchy: Priority DESC → Deadline ASC → Value DESC → ID
└───────────┬────────────┘
            ↓
┌────────────────────────┐
│   0/1 Knapsack (DP)    │ Dynamic Programming: O(n · W)
│      IMPLEMENTED       │ Maximizes loaded payload value within vehicle weight limit
└───────────┬────────────┘
            ↓
┌────────────────────────┐
│      Packing Plan      │ Backtracks optimal table coordinates
│      IMPLEMENTED       │ Outputs loaded manifest & mathematical explanations
└───────────┬────────────┘
            ↓
┌────────────────────────┐
│  Dijkstra Pathfinding  │ Greedy Relaxation (Binary Min-Heap): O((V + E) log V)
│      IMPLEMENTED       │ Pairwise shortest road paths across street network
└───────────┬────────────┘
            ↓
┌────────────────────────┐
│  Nearest-Neighbor TSP  │ Polynomial Heuristic: O(K · (V + E) log V)
│      IMPLEMENTED       │ Closed-loop delivery tour returning to the Depot
└───────────┬────────────┘
            ↓
┌────────────────────────┐
│  Final Dispatch Plan   │ Ordered stops, mileage calculation & schedule ETAs
│      IMPLEMENTED       │ Turn-by-Turn Delivery Manifest & KPI summary
└────────────────────────┘
```

### Assignment Phase Breakdown

| Phase | Description | Status |
| :--- | :--- | :--- |
| **Phase 1** | Problem formulation, data specifications, planar road graph modeling ($G=(V,E,W)$), algorithm selection. | **Complete** |
| **Phase 2** | Package prioritization (Merge Sort) &amp; payload optimization (0/1 Knapsack Dynamic Programming). | **Complete** |
| **Phase 3** | Dijkstra single-source shortest path &amp; Nearest-Neighbor TSP closed-loop route tour sequencing. | **Complete** |
| **Phase 4** | Empirical benchmarking harness, theoretical Big-O validation, scalability stress testing, SVG charts. | **Complete** |
| **Phase 5** | Integrated Courier Planner UI, final audit (`FINAL_AUDIT.md`), viva defense packaging, end-to-end testing. | **Complete** |

---

## 3. Main Navigation Structure

The application provides a 9-section modular navigation layout:

1. **Dashboard:** Project overview, problem statement, 5-phase status track, summary metric cards, and quick jump links.
2. **Parcels:** Full dataset management table, candidate demand vs. vehicle capacity budget tracker, custom order creation form, edit modal, and CSV reload.
3. **Sorting:** Divide-and-Conquer Merge Sort visualization, multi-criteria selector (Courier Priority, Deadline, Value, Weight), before/after comparison tables, and transition order trace.
4. **Knapsack Optimizer:** 2D Dynamic Programming matrix view, capacity slider ($W$), utilization gauge, optimized packing plan summary, and per-parcel mathematical inclusion/exclusion explanations.
5. **Delivery Graph:** Interactive SVG planar street map ($V=6, E=10$), adjacency list inspector, and node connection diagnostics.
6. **Route Planner:** Point-to-point Dijkstra pathfinding inspector, step-by-step relaxation trace, and interactive Nearest-Neighbor tour generator.
7. **Courier Planner:** Dedicated 7-stage automated pipeline runner (`[Run Complete Plan]`), live stage stepper cards, KPI metrics, and Turn-by-Turn Dispatch Manifest.
8. **Performance & Benchmarks:** Empirical runtime charts (4 interactive SVG scaling graphs), 29-measurement data table, and in-browser re-benchmarking harness.
9. **Documentation:** Coursework documentation, 5 core Viva defense questions with detailed proofs, and system running instructions.

---

## 4. Algorithmic Modules & Technical Details

### A. Parcel Management & Validation Engine (`src/parcel.js`, `src/parcel.py`)
- **Schema Constraints:**
  - `parcel_id`: Unique non-empty string. Duplicate IDs strictly rejected.
  - `weight`: Strictly $> 0\text{ kg}$ (floating-point or integer).
  - `value`: Non-negative ($\ge 0$ currency ₹).
  - `deadline`: Strictly formatted 24-hour time `HH:MM` (00:00 to 23:59). Converted to integer minutes for sorting.
  - `priority`: One of three discrete SLA tiers: `High`, `Medium`, or `Low`.
  - `delivery_location`: Destination node identifier (e.g., `C1`–`C5`). Non-empty.
- **Validation Error Handling:** Descriptive alerts rendered in dedicated UI container without throwing unhandled exceptions or crashing the app.

---

### B. Divide-and-Conquer Merge Sort (`src/sorting.js`, `src/sorting.py`)
- **Complexity:** Guaranteed $\Theta(n \log n)$ time in best, worst, and average cases.
- **Stability:** Stable sorting preserves arrival order among identical tiers.
- **Multi-Tier Deterministic Tie-Breakers:**
  1. **Mode A — Priority Sorting (Courier Standard):**
     - Primary: High (3) > Medium (2) > Low (1) SLA tier.
     - Tie-Breaker 1: Earlier delivery deadline (e.g., 09:45 ranks before 11:30).
     - Tie-Breaker 2: Higher commercial value (₹).
     - Tie-Breaker 3: Ascending Parcel ID.
  2. **Mode B — Deadline Sorting (Urgency SLA Mode):**
     - Primary: Earliest deadline first (chronological ASC).
     - Tie-Breaker 1: Priority SLA tier (High > Medium > Low).
     - Tie-Breaker 2: Commercial value (Higher first).
     - Tie-Breaker 3: Ascending Parcel ID.
  3. **Mode C — Value Sorting (Revenue Maximization):**
     - Primary: Highest commercial value first (DESC).
     - Tie-Breaker 1: Lowest parcel weight (kg ASC).
     - Tie-Breaker 2: Priority SLA tier.
     - Tie-Breaker 3: Ascending Parcel ID.
  4. **Mode D — Weight Sorting (Lightest First):**
     - Primary: Lowest weight first (kg ASC).
     - Tie-Breaker 1: Priority SLA tier (High > Medium > Low).
     - Tie-Breaker 2: Delivery deadline (Earlier first).
     - Tie-Breaker 3: Ascending Parcel ID.
- **Real Comparison Counter:** Tracks actual recursive merge comparisons executed (no hardcoded counters).
- **Position Displacement Badges:** Computes rank deltas (`▲ +X`, `▼ -X`, `= Same`).

---

### C. 0/1 Knapsack Dynamic Programming (`src/knapsack.js`, `src/knapsack.py`)
- **Problem Formulation:**
  $$\max \sum_{i \in S} v_i \quad \text{subject to} \quad \sum_{i \in S} w_i \le W, \quad S \subseteq \{1, \dots, n\}$$
- **Recurrence:**
  $$\text{DP}[i][w] = \begin{cases} \text{DP}[i-1][w] & \text{if } w_i > w \\ \max(\text{DP}[i-1][w],\; v_i + \text{DP}[i-1][w - w_i]) & \text{if } w_i \le w \end{cases}$$
- **Integer Weight Scaling:** Scales decimal weights (e.g. $4.2\text{ kg} \times 10 = 42$) to eliminate floating-point representation drift.
- **Backtracking & Manifest Generation:** Traces back from $\text{DP}[n][W]$ to $\text{DP}[0][0]$. Unselected candidate parcels receive clear mathematical explanations (e.g. "Excluded: weight exceeds remaining vehicle capacity").
- **Independence from Sorting:** Input parcels are processed canonically, ensuring identical DP matrices and optimal values regardless of active UI sort mode.

---

### D. Delivery Graph & Shortest Paths (`src/graph.js`, `src/graph.py`)
- **Planar Road Network:** Undirected weighted graph $G=(V,E,W)$ with 6 nodes (`Depot`, `C1`, `C2`, `C3`, `C4`, `C5`) and 10 bidirectional street edges.
- **Dijkstra Algorithm:**
  - Employs a Min-Heap priority queue achieving $O((V + E) \log V)$ time.
  - Computes exact turn-by-turn road distances and shortest node paths.
  - Rejects negative edge weights during graph validation.
  - Handles disconnected nodes gracefully with `Infinity` distance and empty path.
- **Nearest-Neighbor TSP Approximation:**
  - Constructs a closed-loop delivery circuit starting and finishing at `Depot`.
  - Polynomial heuristic running in $O(K \cdot (V + E) \log V)$ time where $K$ is unique delivery locations.
  - Deduplicates multiple parcels assigned to the same node to ensure each physical stop is visited once.
  - Clearly identified in the UI and documentation as an approximation heuristic.

---

### E. Integrated 7-Stage Courier Pipeline (`src/pipeline.js`, `src/pipeline.py`)
Orchestrates all algorithmic modules in a single continuous pipeline:
1. **Stage 1 — Ingestion & Schema Validation:** Validates raw records and aborts safely if invalid.
2. **Stage 2 — SLA Prioritization:** Applies Merge Sort under selected dispatch criteria.
3. **Stage 3 — Vehicle Payload Optimization:** Executes 0/1 Knapsack DP to maximize cargo value.
4. **Stage 4 — Destination Stop Extraction:** Deduplicates delivery customer nodes from selected cargo.
5. **Stage 5 — All-Pairs Shortest Path Matrices:** Runs Dijkstra from Depot and between delivery stops.
6. **Stage 6 — Closed-Loop Tour Sequencing:** Executes Nearest-Neighbor heuristic starting/ending at Depot.
7. **Stage 7 — Turn-by-Turn Manifest Generation:** Produces driver schedule with arrival ETAs, leg distances, cumulative mileage, and parcel drop-offs.

---

## 5. How to Run, Test, and Benchmark

### Prerequisites
- Node.js (v16+, zero external runtime npm dependencies required)
- Python (v3.8+, optional for Python reference test verification)

### 1. Launch Local Application Server
```bash
npm run dev
# Starts local development server at http://localhost:3000
```
Open **`http://localhost:3000`** in any modern web browser.

### 2. Run Automated JavaScript Test Suite
```bash
npm test
```
Executes all 5 JavaScript test suites:
- `tests/test_parcel_sorting.js` (23 unit tests)
- `tests/test_knapsack_comprehensive.js` (12 unit tests)
- `tests/test_phase2.js` (13 regression tests)
- `tests/test_graph_routing.js` (15 graph/routing tests)
- `tests/test_integrated_pipeline.js` (16 pipeline tests)
**Result:** `79/79 TESTS PASSED (100%)`

### 3. Run Automated Python Test Suite
```bash
npm run test:python
```
Executes all 5 Python test suites:
- `tests/test_parcel_sorting.py` (19 unit tests)
- `tests/test_knapsack_comprehensive.py` (12 unit tests)
- `tests/test_phase2.py` (11 regression tests)
- `tests/test_graph_routing.py` (15 graph/routing tests)
- `tests/test_integrated_pipeline.py` (16 pipeline tests)
**Result:** `73/73 TESTS PASSED (100%)`

### 4. Run Performance Benchmarking Harness
```bash
npm run benchmark
# or: python src/benchmark.py
```
Executes 29 high-resolution empirical profiling runs across Merge Sort ($n=10 \dots 1000$), Knapsack DP ($n=15 \dots 300, W=15 \dots 150$), Dijkstra ($|V|=6 \dots 250$), and Nearest-Neighbor TSP ($K=3 \dots 24$).  
Outputs saved to `results/benchmark_results.csv` and `results/benchmark_results.json`.

---

## 6. Dataset Formats

### 1. Parcel Dataset (`datasets/sample_parcels.csv`)
```csv
parcel_id,weight,value,deadline,priority,delivery_location
P001,4.2,850,11:30,High,C1
P002,3.8,720,10:00,High,C2
P003,5.5,930,12:00,Medium,C3
P004,2.1,400,10:30,High,C1
P005,6.0,1100,14:00,Low,C4
P006,1.5,300,09:45,High,C2
P007,4.0,750,13:00,Medium,C5
P008,3.2,600,11:00,Medium,C3
P009,2.8,510,12:30,Low,C4
P010,5.0,880,15:00,Low,C5
P011,1.8,350,10:15,High,C1
P012,3.5,650,13:30,Medium,C2
```

### 2. Street Graph Dataset (`datasets/sample_graph.csv`)
```csv
source,target,distance_km
Depot,C1,4.5
Depot,C2,6.2
C1,C2,3.1
C1,C3,5.8
C2,C4,4.2
C2,C5,5.3
C3,C4,3.7
C4,C5,2.9
C3,C5,6.4
Depot,C4,8.0
```

---

## 7. Viva Voce Defense Preparation Guide

### Question 1: Why use Merge Sort over Quicksort or Heapsort for parcel prioritization?
**Answer:**
- **Worst-case guarantee:** Merge Sort guarantees $\Theta(n \log n)$ time in all cases. Quicksort degrades to $O(n^2)$ when pivots are unbalanced (e.g., pre-sorted arrays).
- **Stability:** Merge Sort is a **stable sorting algorithm**, meaning parcels with identical priority tiers preserve their original arrival order. Neither standard Quicksort nor Heapsort is stable without additional memory overhead.
- **Predictability:** In logistics and courier SLAs, guaranteed bounded latency is preferred over variable in-place sorting.

### Question 2: Why is the 0/1 Knapsack problem solved using Dynamic Programming rather than a Greedy heuristic?
**Answer:**
- **Counterexample to Greedy:** Consider items with weights `[2, 3, 4, 5]` and values `[3, 4, 5, 6]` with capacity $W = 5\text{ kg}$. A greedy heuristic based on value chooses item 4 (value 6, weight 5), yielding total value ₹6. However, Dynamic Programming selects items 1 and 2 (weights $2+3=5\text{ kg}$, values $3+4=7$), achieving optimal value **₹7**.
- **Atomic Constraints:** Parcels cannot be divided into fractional units (unlike Fractional Knapsack, which can be solved greedily). Dynamic Programming evaluates the overlapping subproblems and optimal substructure in $O(n \cdot W)$ time, guaranteeing global optimality.

### Question 3: What does it mean that 0/1 Knapsack DP is "pseudo-polynomial"?
**Answer:**
- An algorithm runs in polynomial time if its runtime is bounded by a polynomial in the *number of input bits* $L$.
- Vehicle capacity $W$ is encoded in binary using $\lceil \log_2 W \rceil$ bits.
- The DP table runtime is $\Theta(n \cdot W) = \Theta(n \cdot 2^{\log_2 W})$, which is exponential with respect to the bit length of $W$. Therefore, it is polynomial with respect to the *numeric value* of $W$, but exponential with respect to the *input representation size*.

### Question 4: How does Dijkstra's algorithm guarantee optimal shortest paths, and why are negative weights prohibited?
**Answer:**
- **Greedy Choice Property:** Dijkstra maintains a set of settled vertices with finalized distances. At each step, it extracts the unsettled vertex $u$ with minimum tentative distance $d[u]$. Because all edge weights $w(u,v) \ge 0$, any alternative path to $u$ via an unsettled node must pass through an edge of non-negative length, making it at least as long as $d[u]$.
- **Negative Edge Failure:** If an edge weight is negative, a longer initial path could later be relaxed to a smaller total distance, invalidating the greedy assumption that settled vertices have finalized optimal distances.

### Question 5: Why use Nearest-Neighbor TSP instead of finding the exact optimal TSP tour?
**Answer:**
- **Computational Intractability:** The Traveling Salesperson Problem is NP-hard. Exact solutions via brute-force require $O(K! \cdot K)$ operations; dynamic programming (Held-Karp) requires $O(K^2 2^K)$ time and space. For large courier routes, exact solving in real time is computationally impractical.
- **Polynomial Heuristic:** Nearest-Neighbor runs in $O(K \cdot (V + E) \log V)$ time, producing a valid closed-loop route in a few milliseconds. In planar metric graphs, Nearest-Neighbor provides a practical initial route for courier dispatch.

---

---

## 8. Academic Submission Documentation & Deliverables

The complete documentation suite is organized in the `docs/` directory:

| Document | File Path | Contents & Evaluation Purpose |
| :--- | :--- | :--- |
| **Final Project Report** | [`docs/FINAL_PROJECT_REPORT.md`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/FINAL_PROJECT_REPORT.md) | Sections A–O: Title page, abstract, problem statement, objectives, architecture Mermaid diagram, algorithm pseudocode, Big-O analysis, results, and future scope. |
| **Viva Defense Guide** | [`docs/VIVA_PREPARATION.md`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/VIVA_PREPARATION.md) | 50 concise, technically rigorous spoken questions and answers across Categories A–G for oral examination. |
| **Demonstration Script** | [`docs/DEMO_SCRIPT.md`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/DEMO_SCRIPT.md) | 5-to-8 minute structured presentation script with exact actions, observations, spoken lines, and fallback protocols. |
| **Submission Checklist** | [`docs/SUBMISSION_CHECKLIST.md`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/SUBMISSION_CHECKLIST.md) | Itemized compliance matrix across all 5 assignment phases and 19 audit checkpoints with PASS ratings. |
| **Final Audit Report** | [`FINAL_AUDIT.md`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/FINAL_AUDIT.md) | Detailed verification report of bugs fixed, test counts, empirical benchmark tables, and submission readiness rubric. |
| **System Architecture** | [`ARCHITECTURE.md`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/ARCHITECTURE.md) | Algorithmic invariants, recurrence proofs, and mathematical state transition definitions. |

---

## 9. Application Screenshots & Visual Proofs

All screenshots were captured directly from the live application on `http://localhost:3000`:

| Figure # | Application View | File Link | Description |
| :---: | :--- | :--- | :--- |
| **Fig 1** | **Dashboard** | [`docs/screenshots/01_dashboard.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/01_dashboard.png) | Project overview, 5-phase status track, live metric counters, and quick navigation. |
| **Fig 2** | **Parcel Management** | [`docs/screenshots/02_parcels.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/02_parcels.png) | Interactive parcel table, capacity budget progress bar, Add parcel form, and Edit modal. |
| **Fig 3** | **Merge Sort Results** | [`docs/screenshots/03_sorting.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/03_sorting.png) | Before vs. after comparison, comparison counter, and position displacement badges. |
| **Fig 4** | **Knapsack Manifest** | [`docs/screenshots/04_knapsack_manifest.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/04_knapsack_manifest.png) | Packed parcel payload table, capacity utilization gauge, and unselected parcel rationales. |
| **Fig 5** | **2D DP Matrix Table** | [`docs/screenshots/05_knapsack_dp_table.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/05_knapsack_dp_table.png) | Full 2D DP matrix with base cases, subproblem transitions, and emerald optimal value cell. |
| **Fig 6** | **Delivery Graph** | [`docs/screenshots/06_delivery_graph.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/06_delivery_graph.png) | Interactive planar road network map ($V=6, E=10$) with live adjacency list inspector. |
| **Fig 7** | **Dijkstra Shortest Path**| [`docs/screenshots/07_dijkstra_shortest_path.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/07_dijkstra_shortest_path.png) | Turn-by-turn road paths, shortest path tree, and Min-Heap relaxation metrics. |
| **Fig 8** | **Nearest-Neighbor Route**| [`docs/screenshots/08_route_tsp.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/08_route_tsp.png) | Closed-loop delivery tour starting and finishing at Depot with cumulative distances. |
| **Fig 9** | **Courier Planner** | [`docs/screenshots/09_courier_pipeline.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/09_courier_pipeline.png) | Integrated 7-stage live stepper cards, KPI summary, and Turn-by-Turn Manifest. |
| **Fig 10**| **Performance Charts** | [`docs/screenshots/10_performance_benchmarks.png`](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/docs/screenshots/10_performance_benchmarks.png) | 4 interactive vector SVG asymptotic scaling curves and 29-measurement empirical table. |

---

## 10. Repository Structure

```text
mini_courier_planner/
├── assets/
│   └── background/
│       ├── background1.mp4                 # 60-FPS ambient road video 1 (11.98 MB)
│       └── background2.mp4                 # 60-FPS ambient road video 2 (1.92 MB)
├── datasets/
│   ├── sample_parcels.csv                  # 12 candidate parcels with weight, value, deadline, SLA
│   └── sample_graph.csv                    # 6-node planar street network (10 road links)
├── docs/                                   # Capstone submission documentation & evidence
│   ├── FINAL_PROJECT_REPORT.md             # Complete Capstone Project Report (Sections A–O)
│   ├── VIVA_PREPARATION.md                 # 50 concise oral examination questions & answers
│   ├── DEMO_SCRIPT.md                      # 5-to-8 minute live demonstration walkthrough script
│   ├── SUBMISSION_CHECKLIST.md             # Itemized 19-point assignment compliance checklist
│   └── screenshots/                        # 10 genuine captured application screenshots
│       ├── 01_dashboard.png
│       ├── 02_parcels.png
│       ├── 03_sorting.png
│       ├── 04_knapsack_manifest.png
│       ├── 05_knapsack_dp_table.png
│       ├── 06_delivery_graph.png
│       ├── 07_dijkstra_shortest_path.png
│       ├── 08_route_tsp.png
│       ├── 09_courier_pipeline.png
│       └── 10_performance_benchmarks.png
├── results/
│   ├── benchmark_results.csv               # 29 empirical benchmark timing records
│   └── benchmark_results.json              # Structured benchmark data for charts
├── src/                                    # Pure algorithm compute engines (Decoupled from DOM)
│   ├── parcel.js                           # JavaScript parcel data model & validation engine
│   ├── parcel.py                           # Python parcel data model & validation engine
│   ├── sorting.js                          # Merge Sort with 4 modes, tie-breakers, and comparison metrics
│   ├── sorting.py                          # Python reference Merge Sort with 4 modes
│   ├── knapsack.js                         # 2D DP 0/1 Knapsack optimizer, integer scaling & backtracking
│   ├── knapsack.py                         # Python reference 0/1 Knapsack optimizer
│   ├── graph.js                            # Graph adjacency list, Dijkstra Min-Heap, Nearest-Neighbor TSP
│   ├── graph.py                            # Python reference graph, Dijkstra, Nearest-Neighbor TSP
│   ├── pipeline.js                         # 7-stage end-to-end courier pipeline orchestration
│   ├── pipeline.py                         # Python reference 7-stage courier pipeline
│   ├── benchmark.js                        # JavaScript in-browser benchmarking harness
│   └── benchmark.py                        # Python high-resolution CLI benchmarking suite
├── tests/
│   ├── test_parcel_sorting.js              # Node.js sorting & validation test suite (23 tests)
│   ├── test_parcel_sorting.py              # Python sorting & validation test suite (19 tests)
│   ├── test_knapsack_comprehensive.js      # Node.js 10-edge-case 0/1 Knapsack test suite (12 tests)
│   ├── test_knapsack_comprehensive.py      # Python 10-edge-case 0/1 Knapsack test suite (12 tests)
│   ├── test_phase2.js                      # Node.js Phase 2 regression suite (13 tests)
│   ├── test_phase2.py                      # Python Phase 2 regression suite (11 tests)
│   ├── test_graph_routing.js               # Node.js Dijkstra & TSP test suite (15 tests)
│   ├── test_graph_routing.py               # Python Dijkstra & TSP test suite (15 tests)
│   ├── test_integrated_pipeline.js         # Node.js integrated pipeline test suite (16 tests)
│   └── test_integrated_pipeline.py         # Python integrated pipeline test suite (16 tests)
├── .gitignore                              # Clean repository exclusion rules
├── requirements.txt                        # Zero-dependency Python standard library documentation
├── dev-server.js                           # Zero-dependency HTTP 206 streaming development server
├── index.html                              # 9-section accessible presentation UI
├── style.css                               # Restrained dark navy / charcoal design system
├── app.js                                  # Application state controller and DOM binding
├── ARCHITECTURE.md                         # Mathematical formulations and system architecture
├── FINAL_AUDIT.md                          # Comprehensive final audit and verification report
├── PROJECT_AUDIT.md                        # Initial project audit and asset analysis
└── package.json                            # Project configuration and test scripts
```

---

## 11. Known Limitations & Future Enhancements

1. **Knapsack Discrete Memory Bounds:**  
   The DP table allocates an $(n+1) \times (W+1)$ matrix. For very large vehicle capacities ($W > 10,000\text{ kg}$) with small discretization intervals, memory consumption increases. A branch-and-bound or FPTAS (Fully Polynomial-Time Approximation Scheme) approach could be adopted for industrial-scale payloads.
2. **Nearest-Neighbor TSP Heuristic Factor:**  
   The Nearest-Neighbor heuristic does not guarantee an optimal TSP tour. For larger graphs, incorporating 2-opt or Christofides' algorithm would yield a tighter approximation ratio ($\le 1.5\times$ optimal).
3. **Session Persistence:**  
   User additions and edits in the browser are stored in-memory during the session. Full SQL/NoSQL database persistence could be integrated for production enterprise deployment.

---

## 12. Academic Disclaimer

This software was developed solely for academic demonstration and assessment in the **Design and Analysis of Algorithms (DAA)** undergraduate curriculum. It illustrates core algorithmic concepts including Divide-and-Conquer, Dynamic Programming, Greedy Graph Relaxation, and Combinatorial Approximation.

