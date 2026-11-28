# Mini-Courier Planner — Viva Voce Defense Preparation Guide

> **Course:** Design and Analysis of Algorithms (DAA)  
> **Project:** Mini-Courier Planner (Capstone Project)  
> **Format:** Concise, technical, easy-to-speak answers (2–4 sentences each) for university oral examination.

---

## Category A: Project Overview

### 1. What is Mini-Courier Planner?
The **Mini-Courier Planner** is an algorithmic decision-support tool for last-mile courier delivery logistics. It takes a pool of candidate packages and a street road network, selects the highest-value cargo subset that fits inside a vehicle's payload capacity, and generates an optimized turn-by-turn driving itinerary.

### 2. What problem does it solve?
It addresses two major logistics bottlenecks simultaneously: discrete resource allocation and spatial tour sequencing. First, it solves the **0/1 Knapsack Problem** to maximize cargo revenue under weight limits. Second, it solves the **Traveling Salesperson Problem (TSP)** over a planar street network using **Dijkstra's shortest paths** and the **Nearest-Neighbor heuristic** to minimize total driving distance.

### 3. What are its inputs and outputs?
- **Inputs:** A candidate parcel dataset (with parcel ID, weight, value, deadline, priority, and destination) and a weighted road network dataset (with source, target, distance in km, and road name).
- **Outputs:** An optimal packing manifest with mathematical inclusion/exclusion explanations, a 2D dynamic programming matrix, shortest driving paths between stops, an approximate closed-loop delivery tour, and an end-to-end turn-by-turn dispatch itinerary.

### 4. What are the main project modules?
The system consists of five decoupled core engines:
1. Parcel Data Model & Validation Engine (`src/parcel.js`, `src/parcel.py`)
2. Divide-and-Conquer Merge Sort (`src/sorting.js`, `src/sorting.py`)
3. 2D Dynamic Programming 0/1 Knapsack Optimizer (`src/knapsack.js`, `src/knapsack.py`)
4. Delivery Graph & Dijkstra / Nearest-Neighbor TSP Engine (`src/graph.js`, `src/graph.py`)
5. Integrated 7-Stage Courier Pipeline Orchestrator (`src/pipeline.js`, `src/pipeline.py`)

### 5. How do the algorithms work together?
Raw parcels are validated and sorted by SLA priority for logistics visibility. Then, the 0/1 Knapsack DP optimizer evaluates all candidate parcels to select the maximum-value payload fitting the vehicle's capacity. The unique delivery destinations of the selected parcels are extracted, pairwise shortest road paths are computed using Dijkstra's algorithm, and the Nearest-Neighbor heuristic sequences these stops into a closed-loop delivery circuit starting and finishing at the depot.

### 6. What are the limitations of the project?
The Nearest-Neighbor TSP heuristic produces a fast polynomial approximation but does not guarantee the global minimum circuit for large numbers of stops. Additionally, the 0/1 Knapsack DP table requires memory proportional to $n \cdot W$, making it pseudo-polynomial rather than purely polynomial for huge weight values. Lastly, road distances are modeled as static physical kilometers without real-time dynamic traffic fluctuations.

---

## Category B: Sorting & Prioritization

### 7. What is sorting?
Sorting is the algorithmic process of arranging elements of a collection into a specific monotonic order (such as ascending or descending) based on one or more comparison keys. In this project, sorting organizes candidate packages by customer urgency, deadlines, commercial value, or physical weight.

### 8. Why is sorting used in this project?
Sorting provides operational visibility into high-priority customer SLAs before vehicle loading occurs. It allows dispatch managers to immediately inspect critical delivery deadlines and premium shipments according to four configurable dispatch criteria.

### 9. What is the time complexity of comparison-based sorting?
Any general comparison-based sorting algorithm has a proven lower bound of $\Omega(n \log n)$ comparisons in the worst case, as established by the decision tree model. Merge Sort achieves this theoretical optimum with $\Theta(n \log n)$ running time across best, worst, and average cases.

### 10. What is a stable sort, and why does it matter here?
A sorting algorithm is **stable** if elements with identical keys preserve their relative input order in the sorted output. Merge Sort is inherently stable. This is critical in logistics because if two packages have the exact same SLA priority tier, the package that was registered earlier maintains its priority without being arbitrarily displaced.

### 11. Does sorting alone guarantee optimal parcel selection for the vehicle?
No. Sorting packages greedily (by value, deadline, or value-to-weight ratio) does not solve the 0/1 Knapsack problem optimally because items are discrete and cannot be fractionally divided. A greedy choice can waste vehicle capacity and yield less total value than a combination of smaller packages computed by Dynamic Programming.

---

## Category C: Dynamic Programming & 0/1 Knapsack

### 12. What is Dynamic Programming?
Dynamic Programming (DP) is an algorithm design technique that solves complex optimization problems by breaking them down into simpler, overlapping subproblems. It computes solutions to subproblems once, stores them in a memory table (memoization), and reuses them to construct the overall optimal solution, satisfying the Principle of Optimality.

### 13. What is the 0/1 Knapsack problem?
Given a set of $n$ items, each with a weight $w_i$ and a value $v_i$, and a vehicle with payload capacity $W$, the 0/1 Knapsack problem seeks a subset of items that maximizes total value $\sum v_i$ subject to $\sum w_i \le W$. The "0/1" constraint means each parcel is an indivisible atomic unit: it is either loaded completely ($x_i = 1$) or excluded entirely ($x_i = 0$).

### 14. Why is Knapsack suitable for parcel selection?
Courier delivery vans operate under strict legal and mechanical axle-weight limits ($W$). Courier parcels are individual physical boxes that cannot be cut in half. The 0/1 Knapsack formulation mathematically models this exact physical and economic reality.

### 15. What do $n$ and $W$ represent in our implementation?
$n$ represents the total number of candidate parcels available at the depot (e.g., $n = 12$ in our sample dataset). $W$ represents the discrete vehicle weight capacity in scaled integer units (e.g., $15.0\text{ kg} \times 10 = 150$ discrete units of $0.1\text{ kg}$).

### 16. What is the DP recurrence relation?
$$\text{DP}[i][w] = \begin{cases} \text{DP}[i-1][w] & \text{if } w_i > w \\ \max\Big(\text{DP}[i-1][w],\; v_i + \text{DP}[i-1][w - w_i]\Big) & \text{if } w_i \le w \end{cases}$$
Where $\text{DP}[i][w]$ represents the maximum commercial value achievable using a subset of the first $i$ parcels with available capacity $w$.

### 17. What are the base cases for the 0/1 Knapsack DP table?
1. $\text{DP}[0][w] = 0$ for all $0 \le w \le W$: Considering zero candidate parcels yields ₹0 total value.
2. $\text{DP}[i][0] = 0$ for all $0 \le i \le n$: A vehicle with zero capacity can carry ₹0 total value.

### 18. How is the optimal value reconstructed into selected parcels?
Backtracking starts at cell $\text{DP}[n][W]$ and moves backward towards $\text{DP}[0][0]$. If $\text{DP}[i][w] \ne \text{DP}[i-1][w]$, parcel $i$ was included: it is added to the optimal manifest, and the search continues at row $i-1$ with remaining capacity $w - w_i$. If values are equal, parcel $i$ was excluded, and the search moves to $\text{DP}[i-1][w]$.

### 19. Why is the 0/1 Knapsack DP algorithm called "pseudo-polynomial"?
The running time is $\Theta(n \cdot W)$, which appears polynomial in the numerical value of $W$. However, in computational complexity theory, input size is measured in bits ($L = \log_2 W$). Because $W = 2^L$, the time complexity is exponential with respect to the input length in bits, making it pseudo-polynomial.

### 20. What is the time and space complexity of our Knapsack implementation?
- **Time Complexity:** $\Theta(n \cdot W)$ operations to populate all cells of the 2D matrix.
- **Space Complexity:** $\Theta(n \cdot W)$ memory cells to store the full DP matrix required for backward parcel path reconstruction.

### 21. Why is a greedy approach not always optimal for 0/1 Knapsack?
Consider weights `[2, 3, 4, 5]` and values `[3, 4, 5, 6]` with capacity $W = 5\text{ kg}$. A greedy heuristic based on highest value chooses item 4 (value ₹6, weight 5 kg). However, Dynamic Programming evaluates combinations and selects items 1 and 2 (weights $2+3=5\text{ kg}$, values $3+4=7$), achieving optimal value **₹7**.

---

## Category D: Graphs & Dijkstra's Algorithm

### 22. What is a graph?
A graph $G = (V, E)$ is a non-linear data structure consisting of a finite set of vertices (or nodes) $V$ representing entities, and a set of edges $E$ representing connections or relationships between pairs of vertices.

### 23. What are vertices and edges in our project?
Vertices ($V$) represent physical geographic locations: the central delivery Depot and customer delivery stops (`C1` through `C5`). Edges ($E$) represent physical road segments connecting two locations, such as the North Arterial or Central Boulevard.

### 24. What is a weighted graph?
A weighted graph assigns a real numerical value (weight) to each edge. In our delivery graph, the weight represents the physical road distance between two connected locations in kilometers ($w \ge 0$).

### 25. What is an adjacency list, and why is it preferred over an adjacency matrix?
An adjacency list stores the graph as a dictionary where each vertex maps to a list of its directly connected neighbors and edge weights. It is preferred because road networks are sparse ($E \ll V^2$). An adjacency list requires only $\Theta(V + E)$ space compared to $\Theta(V^2)$ for an adjacency matrix, and enables faster neighbor iteration during Dijkstra relaxation.

### 26. What is Dijkstra's algorithm?
Dijkstra's algorithm is a greedy single-source shortest path algorithm. Given a source vertex $s$, it finds the minimum distance and shortest physical route to all other reachable vertices in a weighted graph with non-negative edge weights.

### 27. Why does Dijkstra require non-negative edge weights?
Dijkstra operates on the greedy choice property: once a vertex is extracted from the priority queue, its shortest distance is finalized and never revisited. If negative edge weights existed, an alternative path through an unvisited vertex could later decrease the total distance, violating the greedy invariant.

### 28. What is a priority queue, and how is it used in Dijkstra?
A priority queue is an abstract data structure where elements are served based on priority. In Dijkstra, a binary min-heap priority queue stores candidate vertices ordered by tentative shortest distance. This reduces the time to find the minimum-distance unsettled vertex from $O(V)$ to $O(\log V)$.

### 29. How is a shortest path reconstructed from Dijkstra's output?
During relaxation, whenever an edge $(u, v)$ improves the distance to vertex $v$, the algorithm records predecessor pointer $\pi[v] = u$. To reconstruct the path to destination $t$, the algorithm backtracks from $t$ through predecessor pointers until reaching source $s$, then reverses the sequence.

### 30. What is Dijkstra's time complexity in our implementation?
Using an adjacency list and a binary min-heap, Dijkstra runs in $O((V + E) \log V)$ time. Each of the $V$ vertices is extracted from the heap once ($O(V \log V)$), and each of the $E$ edges is relaxed at most once ($O(E \log V)$).

---

## Category E: TSP & Route Approximation

### 31. What is the Travelling Salesperson Problem (TSP)?
The Traveling Salesperson Problem seeks the shortest possible closed-loop tour that visits a designated set of customer locations exactly once and returns to the starting origin (the depot). It is a well-known NP-hard problem in combinatorial optimization.

### 32. What is the Nearest-Neighbor heuristic?
The Nearest-Neighbor heuristic is a greedy polynomial-time approximation for TSP. Starting at the depot, the vehicle iteratively selects the closest unvisited delivery destination according to Dijkstra shortest-path road distance, visits it, and marks it as visited. Once all stops are visited, the vehicle returns directly to the depot.

### 33. How does the heuristic select the next delivery location?
At current stop $u$, the algorithm consults Dijkstra's distances to all remaining unvisited stops $S \subseteq \text{unvisited}$. It selects destination $v = \arg\min_{s \in S} \text{dist}(u, s)$. If two stops have equal distance, it applies deterministic alphabetical tie-breaking.

### 34. Why is the Nearest-Neighbor result called an "approximation"?
It makes greedy local decisions without evaluating global future consequences. Because it cannot "see ahead," the vehicle may be forced to take an exceptionally long, inefficient return trip on the final leg, meaning the total distance is an approximate upper bound rather than a mathematically guaranteed global minimum.

### 35. Does Nearest-Neighbor always find the shortest tour?
No. In worst-case metric graphs, Nearest-Neighbor can produce tours with an approximation ratio of $\frac{1}{2}\lceil \log_2 K \rceil$. However, for typical planar road networks and small delivery sets ($K \le 6$), it produces very efficient circuits in a fraction of a millisecond.

### 36. How does the implementation handle unreachable locations in disconnected graphs?
If a customer stop is in an isolated graph component with no connecting roads from the depot, Dijkstra reports distance `Infinity`. The pipeline detects this at Stage 5, halts execution safely, and outputs an informative error message explaining that the stop is unreachable, preventing application crashes.

### 37. Why does the courier route return to the depot?
In real logistics operations, courier delivery vehicles are based at a central warehouse or sorting hub. At the end of the shift, the vehicle must return to the depot to park, refuel, and unload any undelivered packages or reverse-logistics returns.

---

## Category F: Complexity & Testing

### 38. What is the difference between time complexity and space complexity?
Time complexity quantifies how an algorithm's execution time (number of basic operations) grows as the input size $n$ increases. Space complexity quantifies the amount of working memory (auxiliary storage) required by the algorithm relative to the input size $n$.

### 39. What are Big-O, Big-Omega, and Big-Theta?
- **Big-O ($O$):** Asymptotic upper bound ($f(n) \le c \cdot g(n)$); represents worst-case growth rate.
- **Big-Omega ($\Omega$):** Asymptotic lower bound ($f(n) \ge c \cdot g(n)$); represents best-case minimum operations.
- **Big-Theta ($\Theta$):** Asymptotically tight bound; the function is bounded both above and below ($c_1 g(n) \le f(n) \le c_2 g(n)$).

### 40. What is the difference between theoretical complexity and measured runtime?
Theoretical complexity (Big-O) is a mathematical abstraction that ignores machine constants, caching, and hardware architecture. Measured runtime is the actual wall-clock time in milliseconds recorded by a CPU timer, which is subject to CPU clock frequencies, memory bandwidth, OS thread scheduling, and JIT compilation.

### 41. Why are different dataset sizes benchmarked in this project?
Benchmarking varied input scales (e.g., $n = 10 \dots 1000$ parcels, $|V| = 6 \dots 250$ nodes) allows us to observe empirical growth trends and verify whether measured runtimes match the theoretical mathematical curve ($n \log n$, $n \cdot W$, or $(V+E)\log V$).

### 42. How are benchmark times measured accurately?
Measurements are collected using high-resolution hardware timers: `performance.now()` in Node.js (sub-microsecond precision) and `time.perf_counter()` in Python. Multiple runs are executed and aggregated using median and interquartile range (IQR) to eliminate outlier noise.

### 43. What edge cases were tested in the test suites?
The 152 automated tests verify:
- Empty parcel lists and zero vehicle capacity ($W = 0$).
- Single parcels too heavy for capacity vs single parcels fitting.
- Negative weights, negative values, and invalid deadlines (`25:00`).
- Duplicate parcel IDs and edit modal self-collision prevention.
- Single-node graphs, self-loops, and disconnected nodes.
- Negative edge weights in road graphs.
- Multiple parcels destined for the same customer location.

---

## Category G: Project-Specific Architecture Questions

### 44. How does the complete 7-stage pipeline work?
The pipeline executes sequentially:
1. Validates parcel records.
2. Applies Merge Sort for SLA prioritization.
3. Solves 0/1 Knapsack DP to select the payload subset.
4. Extracts and deduplicates unique destination nodes.
5. Runs Dijkstra all-pairs shortest paths across the street network.
6. Sequences stops into a closed-loop tour via Nearest-Neighbor.
7. Assembles the final Turn-by-Turn Dispatch Manifest.

### 45. Why is parcel sorting kept decoupled from Knapsack optimization?
Sorting and Knapsack solve fundamentally different problems. Sorting is a multi-criteria SLA presentation tool; Knapsack is a discrete combinatorial optimization tool. Forcing Knapsack to accept pre-sorted greedy orders would destroy global optimality. In our architecture, Knapsack processes parcels canonically, ensuring the mathematically optimal subset is selected regardless of the active sorting view.

### 46. How are duplicate delivery locations handled?
If five selected packages are all destined for customer `C1`, the extraction stage (`Stage 4`) groups them under a single destination stop. In the final tour, the vehicle stops at `C1` only once and drops off all five packages simultaneously, preventing redundant mileage.

### 47. What happens when the vehicle capacity is too small to carry any parcel?
If vehicle capacity $W$ is smaller than the lightest parcel (or if $W = 0$), the 0/1 Knapsack DP returns optimal value ₹0 and an empty selected manifest. The pipeline detects that zero packages were loaded, sets total distance to $0.0\text{ km}$, and generates a safe stationary manifest without throwing errors.

### 48. What happens if a destination is unreachable due to a road closure?
At Stage 5, Dijkstra detects that distance to that node is `Infinity`. The pipeline immediately halts at Step 5, displays a clear warning card identifying the disconnected stop, and informs the dispatcher that a route cannot be formed.

### 49. What was the most challenging technical part of the project?
The most challenging aspect was implementing discrete integer scaling for 0/1 Knapsack to handle decimal parcel weights (e.g. $4.2\text{ kg}$) without floating-point drift, while maintaining strict dual-stack algorithmic parity between JavaScript and Python.

### 50. What would you improve in a future version?
In a future release, I would implement the 2-Opt local search heuristic to refine the Nearest-Neighbor tour, support multi-vehicle fleet routing (Capacitated Vehicle Routing Problem), and incorporate real-time dynamic traffic APIs.
