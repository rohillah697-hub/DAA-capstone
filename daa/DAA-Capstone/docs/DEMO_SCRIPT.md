# Mini-Courier Planner — Live Demonstration Script

> **Purpose:** Step-by-step 5-to-8 minute examiner demonstration script for college DAA capstone evaluation.  
> **Target Audience:** External Examiner / Faculty Evaluation Committee.  
> **Preparation:** Server running at `http://localhost:3000`.

---

## 1. Demonstration Overview & Timing

| Minute | Stage / Section | Key Objective |
| :---: | :--- | :--- |
| **0:00 – 1:00** | Introduction & Problem Formulation | Open Dashboard; explain last-mile delivery challenge and dual optimization problems. |
| **1:00 – 2:00** | Parcel Management & Validation | Demonstrate strict schema enforcement and live table CRUD. |
| **2:00 – 3:15** | Package Prioritization (Merge Sort) | Run Merge Sort; demonstrate stable tie-breakers, comparison counts, and position deltas. |
| **3:15 – 4:45** | 0/1 Knapsack Vehicle Payload DP | Demonstrate 2D DP matrix table, capacity slider, optimal backtracking, and exclusion rationales. |
| **4:45 – 5:45** | Delivery Graph & Dijkstra Pathfinding | Inspect planar street network; run Dijkstra shortest paths with Min-Heap relaxation. |
| **5:45 – 7:00** | Nearest-Neighbor TSP & Complete Pipeline | Run 7-stage automated pipeline; inspect Turn-by-Turn Dispatch Manifest. |
| **7:00 – 8:00** | Benchmarking & Conclusion | Show SVG asymptotic scaling charts; present viva summary; answer questions. |

---

## 2. Step-by-Step Live Walkthrough

### Step 1: Introduction & Dashboard Overview (Minute 0:00 – 1:00)
- **Action to Perform:** Open browser to `http://localhost:3000/#dashboard`.
- **Expected Observation:** The application header displays `"Mini Courier Planner"` with the `"Phases 1–5 Complete"` badge. Metric cards show 12 parcels, 45.6 kg candidate cargo, 6 street nodes, and the 5-phase status track.
- **What to Say to Examiner:**
  > *"Good morning, respected examiners. Last-mile parcel delivery accounts for over half of total courier logistics costs. The Mini-Courier Planner solves two computational bottlenecks: first, discrete payload selection under vehicle weight limits using 0/1 Knapsack Dynamic Programming, and second, shortest path and route sequencing across street networks using Dijkstra's algorithm and the Nearest-Neighbor TSP heuristic. Our dashboard tracks all five project phases, implemented without external third-party dependencies in dual JavaScript and Python stacks."*

---

### Step 2: Parcel Management & Validation (Minute 1:00 – 2:00)
- **Action to Perform:** Click the **Parcels** navigation tab. Click the `+ Add Parcel` button. Enter an invalid weight `-3` and deadline `26:00`, then click `Save`.
- **Expected Observation:** A red alert container displays: `"Weight must be strictly greater than 0 kg"` and `"Deadline must follow 24-hour HH:MM format"`.
- **Action to Perform:** Correct inputs to: ID `P099`, Weight `2.5`, Value `500`, Deadline `10:30`, Priority `High`, Destination `C1`. Click `Save`.
- **Expected Observation:** Parcel `P099` is added to the table. The vehicle capacity progress bar and candidate parcel counter update immediately.
- **Action to Perform:** Click `✕` to delete parcel `P099` (or click `"Reset to Default CSV"` to restore canonical 12 parcels).
- **What to Say to Examiner:**
  > *"Our parcel management engine enforces strict schema validation: parcel weights must be strictly positive, values non-negative, deadlines formatted in 24-hour time, and IDs uniquely indexed. When invalid records are entered, the system prevents invalid state insertion with descriptive alerts rather than throwing unhandled exceptions."*

---

### Step 3: Divide-and-Conquer Merge Sort (Minute 2:00 – 3:15)
- **Action to Perform:** Click the **Sorting** navigation tab. Leave criteria on `"Priority → Deadline → Value (Courier Standard)"` and click `Sort Parcels`.
- **Expected Observation:** The **Before Sorting** table is displayed alongside the **After Sorting** table. Comparison badge shows `32 Comparisons`. Position shift badges (`▲ +X`, `▼ -X`, `= Same`) appear on each row.
- **What to Say to Examiner:**
  > *"Here we demonstrate Divide-and-Conquer Merge Sort, running in guaranteed $\Theta(n \log n)$ time. Notice how High-priority parcels jump to the top with green promotion badges. When priorities are equal, our algorithm executes deterministic multi-tier tie-breakers: breaking priority ties by earlier deadline, deadline ties by commercial value, and remaining ties by parcel ID. Because Merge Sort is stable, identical packages preserve their arrival sequence."*

---

### Step 4: 0/1 Knapsack Dynamic Programming (Minute 3:15 – 4:45)
- **Action to Perform:** Click the **Knapsack Optimizer** navigation tab. Set Vehicle Capacity to `15` kg and click `Run 0/1 Knapsack`.
- **Expected Observation:**
  - Utilization bar shows: `13.5 kg / 15.0 kg (90.0%)`.
  - Optimal value displays: `₹2,500`.
  - Selected table lists `{P001 (4.2kg, ₹850), P002 (3.8kg, ₹720), P003 (5.5kg, ₹930)}`.
  - 2D DP matrix renders with cell `DP[12][150] = 2500` highlighted in emerald green. Backtracking path coordinates are highlighted in purple.
- **Action to Perform:** Scroll to the 2D DP table and point out row 0 and column 0 base cases.
- **What to Say to Examiner:**
  > *"This is our 0/1 Knapsack Dynamic Programming engine. Because parcels are atomic and cannot be fractionally divided, a greedy approach fails to maximize revenue. Our algorithm discretizes decimal weights to 0.1 kg units and constructs an $(n+1) \times (W+1)$ matrix. Cell DP[12][150] confirms the global maximum value of ₹2,500 at 13.5 kg. The unselected table provides mathematically honest rationales for excluded parcels based on DP recurrence state transitions."*

---

### Step 5: Delivery Graph & Dijkstra Pathfinding (Minute 4:45 – 5:45)
- **Action to Perform:** Click the **Delivery Graph** tab, then switch to the **Route Planner** tab.
- **Expected Observation:** The SVG map displays the 6-node planar street network. On the Route Planner, set Destination to `C5` and click `Calculate Shortest Path`.
- **Expected Observation:** Path displays: `Depot → C2 → C5` with total distance `11.5 km`. The shortest path tree to all 6 nodes is tabulated below.
- **What to Say to Examiner:**
  > *"We model our road network as an undirected weighted planar graph with 6 vertices and 10 edges. Dijkstra's algorithm uses a binary min-heap priority queue running in $O((V+E)\log V)$ time. The algorithm correctly discovers that travelling from Depot to C5 via Central Boulevard (C2) requires 11.5 km, relaxing edges without assuming direct roads exist where they do not."*

---

### Step 6: Integrated 7-Stage Pipeline Execution (Minute 5:45 – 7:00)
- **Action to Perform:** Click the **Courier Planner** tab (`#sec-courier-planner`). Click `[Run Complete Plan]`.
- **Expected Observation:**
  - All 7 live stepper cards transition sequentially to green `"Completed"` badges with individual runtimes.
  - KPI summary shows: `3 parcels`, `13.5 kg payload`, `₹2,500 value`, `3 unique stops (C1, C2, C3)`, `20.6 km tour distance`.
  - The **Turn-by-Turn Manifest** table renders 4 driving legs:
    1. Leg 1: `Depot → C1` ($4.5\text{ km}$) — Drops parcel P001.
    2. Leg 2: `C1 → C2` ($3.1\text{ km}$) — Drops parcel P002.
    3. Leg 3: `C2 → C3` ($6.8\text{ km}$) — Drops parcel P003.
    4. Leg 4: `C3 → Depot` ($6.2\text{ km}$ via C1/Depot) — Base return.
- **What to Say to Examiner:**
  > *"This is our integrated courier pipeline orchestrating all components in seven automated stages. Notice that although candidate packages were destined for various locations, the pipeline extracted only the unique stops of the loaded parcels ({C1, C2, C3}), eliminating unnecessary travel to C4 or C5. The Nearest-Neighbor heuristic constructs a closed-loop delivery tour returning to Depot with total travel of 20.6 km."*

---

### Step 7: Performance Benchmarks & Conclusion (Minute 7:00 – 8:00)
- **Action to Perform:** Click the **Performance & Benchmarks** tab (`#sec-performance`).
- **Expected Observation:** 4 interactive SVG scaling charts render for Merge Sort ($n=10 \dots 1000$), Knapsack DP ($n \times W = 225 \dots 45,000$), Dijkstra ($|V|=6 \dots 250$), and Nearest-Neighbor TSP ($K=3 \dots 24$). The 29-record empirical measurement table is populated below.
- **What to Say to Examiner:**
  > *"Finally, we evaluated asymptotic scaling using high-resolution hardware timers. The charts confirm our theoretical Big-O models: Merge Sort follows an $n \log n$ curve, Knapsack DP scales bilinearly with $n \times W$, and Dijkstra exhibits efficient logarithmic heap relaxation up to 250 vertices. All 152 automated tests across JavaScript and Python pass with zero defects. Thank you, and I am ready for questions."*

---

## 3. Fallback Plan (If Live Browser Fails)

If the local web server fails to respond during the viva examination, follow this instant fallback protocol:

### Fallback Protocol A: Verify Test Suite in Terminal (30 Seconds)
Open a terminal in the project directory and execute:
```bash
npm test
# Shows 79/79 JavaScript unit tests passing in ~1.5s
npm run test:python
# Shows 73/73 Python unit tests passing in ~2.0s
```
*Examiner Explanation:* *"Our algorithmic core is fully verified by 152 unit tests executing across both Node.js and Python test runners."*

### Fallback Protocol B: Present Pre-Captured High-Resolution Screenshots
Open the `docs/screenshots/` folder containing verified outputs:
- `docs/screenshots/01_dashboard.png` (Dashboard & Phase Track)
- `docs/screenshots/03_sorting.png` (Merge Sort before vs after)
- `docs/screenshots/04_knapsack_manifest.png` (Packed optimal payload)
- `docs/screenshots/05_knapsack_dp_table.png` (2D DP matrix with backtracking path)
- `docs/screenshots/07_dijkstra_shortest_path.png` (Shortest path tree)
- `docs/screenshots/09_courier_pipeline.png` (7-stage live stepper and Turn-by-Turn Manifest)
- `docs/screenshots/10_performance_benchmarks.png` (4 SVG asymptotic scaling curves)
