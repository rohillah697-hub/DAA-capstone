# Phase 1 Design Decisions & Documented Assumptions
## Mini-Courier Planner (College DAA Capstone Project)

This document provides explicit theoretical rationales and academic justifications for all major algorithmic and architectural decisions made in Phase 1 of the Mini-Courier Planner, along with foundational project assumptions.

---

### 1. Design Decisions & Algorithmic Rationale

#### 1.1 Why Merge Sort Was Chosen
* **Selected Algorithm**: Merge Sort.
* **Alternatives Considered**: Quick Sort, Bubble/Insertion Sort, Heap Sort.
* **Decision Rationale**:
  1. **Worst-Case Guarantee**: Quick Sort has an average time complexity of $O(n \log n)$, but degrades to $O(n^2)$ if the pivot partitioning is unbalanced (e.g., already sorted or identical keys). Merge Sort strictly guarantees $O(n \log n)$ time in all cases (best, average, and worst).
  2. **Stability**: Merge Sort is inherently stable. It preserves the original relative arrival order of parcels that have identical priority and deadline values, ensuring deterministic and fair customer order processing.
  3. **Multi-Key Determinism**: By combining Merge Sort with our 4-tuple comparison key `(-priority, deadline, -value/weight, parcel_id)`, sorting output is 100% reproducible and unambiguous during viva demonstrations.

#### 1.2 Why 0/1 Knapsack is Appropriate
* **Problem Type**: Discrete 0/1 Knapsack.
* **Alternatives Considered**: Fractional Knapsack, Unbounded Knapsack, Bin Packing.
* **Decision Rationale**:
  1. **Physical Indivisibility**: In real-world courier operations, packages are atomic discrete units. A customer order cannot be divided (e.g., a courier cannot deliver 40% of a laptop or 60% of a medical sample). Each parcel must either be loaded completely ($x_i = 1$) or deferred to a later trip ($x_i = 0$).
  2. **Strict Payload Constraint**: Delivery vehicles (vans, motorbikes, cargo bikes) possess legally and mechanically enforced payload capacity limits ($W_{max}$). Overloading violates safety and vehicle regulations.

#### 1.3 Why Dynamic Programming is Used
* **Paradigm**: Dynamic Programming (Bottom-Up Tabulation).
* **Alternatives Considered**: Greedy Value/Weight Heuristic, Exhaustive Search (Brute Force).
* **Decision Rationale**:
  1. **Greedy Heuristics Fail for Discrete Items**: A greedy strategy (e.g., sorting by $\frac{\text{value}}{\text{weight}}$ ratio and greedily picking items) guarantees optimality only for *Fractional* Knapsack. For *0/1 Knapsack*, greedy selection can leave unutilized capacity or pass over higher-value combinations, yielding suboptimal results.
  2. **Optimal Substructure & Overlapping Subproblems**: The decision to include or exclude parcel $i$ reduces to subproblems of smaller capacity ($w - w_i$) and fewer items ($i - 1$). Dynamic programming stores solutions to these overlapping subproblems in a 2D table, preventing redundant recomputations.
  3. **Computational Efficiency**: Exhaustive search checks $2^n$ subsets ($O(2^n)$ time, intractable even for $n = 30$). Dynamic programming solves the problem in $\Theta(n \cdot W_{max})$ pseudo-polynomial time, which is fast and deterministic for realistic vehicle capacities.

#### 1.4 Why an Adjacency List is Used
* **Selected Representation**: Adjacency List (Hash Map: `dict` of `(neighbor, distance)` tuples).
* **Alternatives Considered**: Adjacency Matrix ($V \times V$ 2D array), Edge List.
* **Decision Rationale**:
  1. **Sparsity of Road Networks**: Urban street graphs and road intersections are planar and sparse. Each street junction connects to only 3 to 5 roads regardless of city size ($|E| \ll |V|^2$). An Adjacency Matrix requires $\Theta(V^2)$ memory, wasting space on non-existent road links ($0$ or $\infty$). An Adjacency List requires only $\Theta(V + E)$ space.
  2. **Optimal Dijkstra Relaxation**: During Dijkstra's algorithm, scanning only the true adjacent roads of node $u$ takes $O(\text{deg}(u))$ time, compared to $\Theta(V)$ time to scan a full row in an Adjacency Matrix. Combined with a binary min-heap, this enables the optimal $O((V + E) \log V)$ runtime.

#### 1.5 Why Dijkstra's Algorithm is Required
* **Selected Algorithm**: Dijkstra's Algorithm with Binary Min-Heap (`heapq`).
* **Alternatives Considered**: Breadth-First Search (BFS), Bellman-Ford, Floyd-Warshall.
* **Decision Rationale**:
  1. **Weights are Non-Negative Physical Distances**: Road lengths cannot be negative ($w(u, v) \ge 0$). Dijkstra is mathematically proven to produce optimal shortest paths on non-negative weighted graphs.
  2. **BFS Cannot Handle Weighted Edges**: BFS only finds shortest paths in unweighted graphs (minimizing road hop counts). A single long highway hop may be 15 km while a two-hop street path is only 4 km. BFS would incorrectly pick the 15 km path.
  3. **Floyd-Warshall is Unnecessarily Expensive**: Floyd-Warshall computes all-pairs shortest paths in $O(V^3)$ time across all graph nodes. In our system, we only need shortest paths between the *selected* delivery stops and depot ($k \ll |V|$). Running Dijkstra $k$ times takes $O(k \cdot (V + E) \log V)$, which is vastly more efficient on sparse graphs.

#### 1.6 Why Nearest-Neighbor TSP is Used Instead of Exact TSP
* **Selected Algorithm**: Nearest-Neighbor Greedy Approximation Heuristic.
* **Alternatives Considered**: Brute-Force Permutations, Held-Karp Dynamic Programming, Branch-and-Bound.
* **Decision Rationale**:
  1. **NP-Hardness of Exact TSP**: The Traveling Salesperson Problem is NP-hard. Evaluating all route permutations takes $O(k!)$ time (e.g., $10! \approx 3.6 \times 10^6$ routes; $20! \approx 2.4 \times 10^{18}$ routes). Held-Karp DP takes $O(k^2 \cdot 2^k)$, which requires exponential time and memory.
  2. **Real-Time Dispatch Feasibility**: Courier logistics systems require instant, predictable tour generation. The Nearest-Neighbor heuristic constructs a complete, valid route in $O(k^2)$ time with zero recursion stack or exponential memory overhead.
  3. **Metric Space Guarantee**: Because edge weights are derived from true shortest road distances computed via Dijkstra, the distance metric satisfies the triangle inequality: $\text{dist}(u, w) \le \text{dist}(u, v) + \text{dist}(v, w)$. This guarantees that Nearest-Neighbor operates on a metric space without anomalies.

#### 1.7 How Dijkstra and TSP Interact
* **Clear Functional Division**:
  * **Nearest-Neighbor TSP** is the **High-Level Route Strategist**: It answers the question *"Which delivery customer should the courier visit next?"* by looking at remaining candidates greedily.
  * **Dijkstra's Algorithm** is the **Low-Level Physical Navigator**: It answers the question *"What is the actual shortest physical road path and road distance to travel from my current location to that customer?"*
* **Why Synergy is Mandatory**:
  * Delivery locations in a city rarely have direct point-to-point road segments connecting them.
  * Nearest-Neighbor cannot function without knowing the distance between customer pairs. Dijkstra computes the true distance matrix and stores predecessor trees.
  * Once Nearest-Neighbor outputs the high-level sequence $[\text{Depot}, L_1, L_3, \text{Depot}]$, Dijkstra's predecessor trees expand this into the complete road-by-road itinerary $[\text{Depot} \to \text{Junction}_A \to L_1 \to L_3 \to \text{Junction}_B \to \text{Depot}]$.

---

### 2. Documented Project Assumptions

The following explicit assumptions form the operational baseline for Phase 1:

1. **[Assumption 1: Single Vehicle Dispatch]**  
   The planning engine models a single courier vehicle operating one delivery route per planning batch with fixed capacity $W_{max}$. (Multi-vehicle fleet routing can be added as a future extension).

2. **[Assumption 2: Atomic Parcels]**  
   Parcels are completely indivisible. Fractional parcels cannot be delivered, mandating 0/1 Knapsack over Greedy Fractional Knapsack.

3. **[Assumption 3: Non-Negative Road Distances]**  
   All road distances/weights satisfy $w(u, v) \ge 0$, fulfilling Dijkstra's non-negativity constraint.

4. **[Assumption 4: Connected Road Network]**  
   The road graph is connected; every customer destination node is reachable from the `Depot`.

5. **[Assumption 5: Bidirectional Roads]**  
   Physical road segments permit two-way vehicular transit ($w(u, v) = w(v, u)$).

6. **[Assumption 6: Closed-Loop Depot Tour]**  
   The delivery vehicle departs from the central `Depot` and must return to the `Depot` after the final delivery.

7. **[Assumption 7: Integer Weights and Capacities]**  
   All parcel weights and vehicle capacity limits are positive integers, enabling standard 2D Dynamic Programming table indexing.

8. **[Assumption 8: Static Operating Environment]**  
   Road network distances, street connections, and parcel attributes remain constant during a single planning execution run.
