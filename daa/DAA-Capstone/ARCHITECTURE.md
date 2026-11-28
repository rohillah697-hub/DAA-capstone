# System Architecture: Mini Courier Planner

**Project:** Mini Courier Planner  
**Curriculum:** Design & Analysis of Algorithms (DAA) Capstone Project  
**Implementation:** Hybrid Vanilla Web Stack (HTML5 / Vanilla CSS / ES6+ JavaScript) + Python Reference Algorithms  
**Evaluation Standard:** University Laboratory Assessment & Viva Voce  

---

## 1. System Mission & Problem Formulation

The **Mini Courier Planner** is an algorithmic decision-support tool addressing the **Last-Mile Courier Delivery Problem**. Last-mile delivery accounts for up to 53% of total shipping costs and is bounded by two distinct computational challenges:

1. **Discrete Resource Allocation (The Knapsack Problem):**
   Given $n$ parcels awaiting delivery, each with weight $w_i$, commercial value $v_i$, urgency deadline $d_i$, and priority SLA tier $p_i$, select an optimal subset of parcels that maximizes total loaded revenue $\sum v_i$ without exceeding the courier vehicle's payload capacity $W$:
   $$\max \sum_{i=1}^n v_i x_i \quad \text{subject to} \quad \sum_{i=1}^n w_i x_i \le W, \quad x_i \in \{0, 1\}$$

2. **Spatial Route Optimization (Shortest Paths & TSP):**
   Given a planar urban road network modeled as a weighted graph $G = (V, E, W)$, compute turn-by-turn shortest paths from the logistics depot to customer delivery zones, and sequence those deliveries into a closed-loop route that minimizes total transit distance and fuel consumption:
   $$\min \sum_{j=1}^{k} \text{dist}(\pi_j, \pi_{j+1}) \quad \text{where } \pi_1 = \pi_{k+1} = \text{Depot}$$

---

## 2. End-to-End Algorithmic Pipeline

The complete five-phase project integrates four foundational algorithmic paradigms into a sequential execution pipeline:

```text
┌─────────────────────────────────────────────────────────────┐
│                      1. PARCEL INGESTION                    │
│   Candidate parcels from CSV dataset or interactive CRUD    │
│   Attributes: ID, Weight (kg), Value (₹), Deadline, SLA, Loc │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 2. PRIORITY SORTING (Merge Sort)            │
│   Paradigm: Divide and Conquer                              │
│   Complexity: O(n log n) Time, O(n) Space, Stable           │
│   Criteria: Priority DESC → Deadline ASC → Value DESC → ID  │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│              3. PAYLOAD OPTIMIZATION (0/1 Knapsack)         │
│   Paradigm: Dynamic Programming (2D Table DP[i][w])         │
│   Complexity: O(n · W) Time, O(n · W) Space                 │
│   Reconstruction: Deterministic Backtracking Path           │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                     4. OPTIMIZED PACKING PLAN               │
│   Delivery manifest: Loaded weight, revenue, utilization %  │
│   Backlogged parcels held for subsequent delivery batches   │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│           5. SHORTEST PATH RELAXATION (Dijkstra's Alg)      │
│   Paradigm: Greedy with Min-Heap Priority Queue             │
│   Complexity: O((V + E) log V) Time, O(V + E) Space         │
│   Status: PHASE 3 PLANNED                                   │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│            6. ROUTE SEQUENCING (Nearest-Neighbor TSP)       │
│   Paradigm: Greedy Polynomial Approximation                 │
│   Complexity: O(k²) Time, O(k) Space (k = delivery stops)   │
│   Status: PHASE 3 PLANNED                                   │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                 7. FINAL DISPATCH DISPATCH MANIFEST         │
│   Turn-by-turn route, ETA schedules, fuel/mileage audit     │
│   Status: PHASE 3 PLANNED                                   │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Modular Architecture & Code Decoupling

The project maintains complete independence between algorithmic compute engines and the user interface. Algorithms are written as pure functions with zero DOM dependencies, permitting standalone execution in Node.js, Python, or automated CI/CD runners.

```text
mini_courier_planner/
├── src/                          # PURE ALGORITHM MODULES (Zero DOM code)
│   ├── sorting.js                # UMD module: Merge sort & multi-tier comparator
│   ├── sorting.py                # Python reference: Merge sort
│   ├── knapsack.js               # UMD module: 2D DP 0/1 knapsack & backtracking
│   ├── knapsack.py               # Python reference: 0/1 knapsack solver
│   └── graph.js                  # Delivery road network model & adjacency list
│
├── datasets/                     # PERSISTENT DATASETS
│   ├── sample_parcels.csv        # 12 real-world candidate parcels
│   └── sample_graph.csv          # 6-node planar street network (10 road segments)
│
├── tests/                        # AUTOMATED TEST HARNESSES
│   ├── test_phase2.js            # Node.js test suite (13 test cases)
│   └── test_phase2.py            # Python test suite (11 test cases)
│
├── assets/                       # STATIC ASSETS
│   └── background/               # Native 60-FPS ambient background videos
│
├── dev-server.js                 # ZERO-DEPENDENCY HTTP/206 STREAMING SERVER
├── index.html                    # 8-SECTION PROFESSIONAL PRESENTATION UI
├── style.css                     # RESTRAINED DARK CHARCOAL DESIGN SYSTEM
└── app.js                        # UI CONTROLLER & EVENT BUS
```

---

## 4. Algorithmic Specifications

### 4.1 Parcel Prioritization: Merge Sort
- **File:** [src/sorting.js](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/src/sorting.js)
- **Paradigm:** Divide-and-Conquer
- **Time Complexity:**
  - Best Case: $\Omega(n \log n)$
  - Average Case: $\Theta(n \log n)$
  - Worst Case: $O(n \log n)$
- **Space Complexity:** $O(n)$ auxiliary array space
- **Stability:** Strictly Stable ($A[i] = A[j] \implies$ initial order preserved)
- **Comparator Hierarchy:**
  1. Primary: Priority Weight ($\text{High}=3 > \text{Medium}=2 > \text{Low}=1$)
  2. Secondary: Delivery Deadline (Minutes from midnight, ascending)
  3. Tertiary: Commercial Value (₹, descending)
  4. Quaternary: Deterministic Parcel ID string comparison

### 4.2 Payload Optimization: 0/1 Knapsack Dynamic Programming
- **File:** [src/knapsack.js](file:///c:/Users/raoak/Desktop/mini%20courrier%20planner/src/knapsack.js)
- **Paradigm:** Dynamic Programming (Memoization via 2D Table)
- **Time Complexity:** $O(n \cdot W)$ pseudo-polynomial
- **Space Complexity:** $O(n \cdot W)$ for matrix storage
- **Recurrence Relation:**
  Let $DP[i][w]$ denote the maximum monetary value achievable using a subset of the first $i$ candidate parcels within capacity limit $w$:
  $$DP[i][w] = \begin{cases} 
  0 & \text{if } i = 0 \text{ or } w = 0 \\
  DP[i-1][w] & \text{if } w_i > w \\
  \max\left(DP[i-1][w], \, v_i + DP[i-1][w - w_i]\right) & \text{if } w_i \le w 
  \end{cases}$$
- **Backtracking Reconstruction:**
  Starting at cell $(n, W)$, traverse backwards to row $0$:
  - If $DP[i][w] \neq DP[i-1][w]$, item $i$ was selected. Subtract $w_i$ from $w$ and prepend item $i$ to the selection set.
  - If $DP[i][w] = DP[i-1][w]$, item $i$ was excluded. Move to $(i-1, w)$.

### 4.3 Shortest Path: Dijkstra's Algorithm (Phase 3 Planned)
- **Target File:** `src/dijkstra.js`
- **Paradigm:** Greedy Relaxation with Min-Heap
- **Time Complexity:** $O((|V| + |E|) \log |V|)$
- **Space Complexity:** $O(|V| + |E|)$ for distance and predecessor arrays
- **Role:** Calculates exact physical transit distance across the planar road graph between the Depot and all delivery nodes.

### 4.4 Route Sequencing: Nearest-Neighbor TSP Heuristic (Phase 3 Planned)
- **Target File:** `src/tsp.js`
- **Paradigm:** Greedy Polynomial Approximation
- **Time Complexity:** $O(k^2)$ where $k \le |V|$ is the number of delivery stops
- **Space Complexity:** $O(k)$ for tour tracking
- **Role:** Generates an ordered circuit starting at Depot, visiting all customer destinations, and returning to Depot.

---

## 5. UI Architecture & View Management

The interface is structured into eight distinct functional views controlled via an application state machine:

| Navigation Item | Primary Purpose | Implementation Phase |
| :--- | :--- | :--- |
| **1. Dashboard** | Executive problem statement, truthful 5-phase status, planned pipeline flow, summary metric cards | Phase 1 & 2 Complete |
| **2. Parcels** | Candidate parcels dataset management, CSV import/reset, custom parcel CRUD, payload capacity gauge | Phase 2 Complete |
| **3. Sorting** | Divide-and-Conquer Merge Sort visualization, multi-criteria selector, before/after table diffs | Phase 2 Complete |
| **4. Knapsack Optimizer** | 2D Dynamic Programming matrix view, capacity adjustment, packing plan manifest, mathematical justifications | Phase 2 Complete |
| **5. Delivery Graph** | Planar street graph visualization ($V=6, E=10$), adjacency list inspector, hover connection diagnostics | Phase 1 Complete (Dijkstra Planned) |
| **6. Route Planner** | Multi-stop dispatch formulation, Dijkstra distance matrix, TSP tour heuristic | Phase 3 Planned |
| **7. Performance** | Empirical runtime benchmarking, asymptotic complexity curves, stress testing harness | Phase 4 Planned |
| **8. Documentation** | Coursework specifications, architecture diagrams, viva defense rationales | Phase 1 & 2 Complete |

---

## 6. Background Video Management Architecture

To meet presentation standards without compromising client-side performance:
- **Dual Video Swap Engine:** Maintains two `<video>` DOM elements (`background1.mp4` and `background2.mp4`).
- **GPU Decoupling:** When Video 1 is active, Video 2 is strictly paused and unloaded from the decoding queue. 0.5 seconds before loop completion, the incoming video pre-buffers and crossfades.
- **Translucent Contrast Filter:** A dark navy overlay (`rgba(11, 15, 25, 0.90)`) ensures that all data tables, numbers, and matrix coordinates maintain WCAG AAA compliance.
- **Graceful Fallback:** If video autoplay is prevented by browser policy or media fails to decode, the application seamlessly presents a high-contrast charcoal canvas with zero layout shifting.
