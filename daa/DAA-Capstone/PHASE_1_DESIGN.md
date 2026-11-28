# PHASE 1 DESIGN DOCUMENT

## A. Project Title
**Mini-Courier Planner**  
*College DAA Capstone Project — Design and Analysis of Algorithms*

---

## B. Problem Statement
The **Mini-Courier Planner** addresses the **Last-Mile Delivery Logistics Optimization Problem** under vehicle capacity and road network constraints. 

In urban logistics, a courier service operates from a central distribution depot. Each day, numerous parcels destined for varying customer locations arrive at the depot. The courier operates a delivery vehicle with a fixed maximum carrying capacity ($W_{max}$ in kg). Because total parcel demand often exceeds vehicle capacity, the courier must select the most valuable subset of packages to load. Furthermore, navigating through a city requires traversing interconnected streets of varying lengths. Transport costs, fuel usage, and delivery times depend directly on the route taken.

The Mini-Courier Planner solves two intertwined algorithmic problems in a single unified workflow:
1. **Discrete Resource Allocation (Item Selection)**: Selecting an optimal subset of complete, non-splittable parcels that maximizes total business value/revenue without exceeding vehicle payload limit $W_{max}$.
2. **Spatial Route Optimization (Path & Tour Planning)**: Finding the true shortest paths through intermediate road intersections and sequencing the customer drop-offs into a closed loop that starts and finishes at the depot with minimum total distance.

---

## C. Objectives
1. **Enforce Customer Service Urgency**: Systematically prioritize candidate packages by priority tiers and delivery deadlines.
2. **Maximize Trip Value under Payload Limit**: Select an optimal combination of discrete parcels within courier weight capacity ($W_{max}$) using 0/1 Knapsack Dynamic Programming.
3. **Model Real Urban Street Networks**: Represent road intersections, dead ends, and corridors as a weighted, sparse planar graph using an Adjacency List.
4. **Compute True Physical Road Paths**: Determine exact shortest road distances and intermediate turn-by-turn nodes between locations using Dijkstra's algorithm.
5. **Optimize Delivery Sequencing**: Produce an efficient, approximate delivery tour starting and ending at the depot using the Nearest-Neighbor TSP heuristic.
6. **Provide Transparent Operational Metrics**: Calculate total distance traveled, capacity utilization percentage, and delivered manifests for evaluation and viva defense.

---

## D. Input and Output

### Input
1. **Parcel Information**: A collection of candidate parcels, each containing:
   * Unique parcel ID (`str`)
   * Weight in kg (`int` $\ge 1$)
   * Value/Reward (`int` $\ge 1$)
   * Delivery deadline slot (`int` $\in [1, 10]$)
   * Priority level (`int`: $3 = \text{High}, 2 = \text{Medium}, 1 = \text{Low}$)
   * Delivery destination node ID (`str`)
2. **Courier Capacity**: Maximum vehicle payload limit $W_{max}$ (positive integer kg).
3. **Delivery Locations**: Identifiers of candidate customer drop points in the service territory.
4. **Weighted Delivery Graph**: Road network graph $G = (V, E, W)$ where:
   * $V$: Set of physical intersections, delivery points, and the central depot.
   * $E$: Set of physical road segments connecting locations.
   * $W$: Non-negative road distances (in km) or travel times ($w(u, v) \ge 0$).

### Output
1. **Prioritized Parcels**: Candidate parcels sorted deterministically by priority, deadline, and value-to-weight ratio.
2. **Selected Parcels**: The global optimal subset of parcels chosen by 0/1 Knapsack DP, displaying total loaded weight, total value, and capacity utilization.
3. **Delivery Route**: The ordered sequence of locations to visit:
   $$\text{Depot} \to \text{Stop}_1 \to \text{Stop}_2 \to \dots \to \text{Stop}_k \to \text{Depot}$$
   along with detailed turn-by-turn road paths between consecutive stops.
4. **Route Distance & Metrics**: Total kilometers traveled, delivery manifest per stop, unassigned backlog items, and payload efficiency.

---

## E. Parcel Data Design

Each parcel represents an atomic, discrete delivery unit with 6 essential attributes:

| Attribute | Data Type | Units / Valid Range | Description & Purpose |
| :--- | :--- | :--- | :--- |
| `parcel_id` | `str` | e.g., `"P01"` | Unique identifier used for tracking, debugging, and manifest generation. |
| `weight` | `int` | $\ge 1$ kg | Physical payload mass. Constrained by vehicle capacity $W_{max}$ in 0/1 Knapsack. |
| `value` | `int` | $\ge 1$ (Currency/Points) | Objective benefit/profit gained upon delivery. Maximized by the 0/1 Knapsack DP. |
| `deadline` | `int` | $1 \dots 10$ (Delivery slots) | Relative dispatch time-window or delivery slot deadline. Low numbers indicate urgency. |
| `priority` | `int` | $1$ (Low), $2$ (Med), $3$ (High) | Customer service tier (e.g., Standard, Expedited, Urgent). Combines with deadline for sorting. |
| `delivery_location` | `str` | Node ID (e.g., `"L1"`) | Target destination vertex in the delivery road graph. |

### Conceptual Data Class
```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Parcel:
    parcel_id: str
    weight: int           # kg (must be > 0)
    value: int            # monetary/utility value (> 0)
    deadline: int         # delivery slot (1 to 10)
    priority: int         # 3: High, 2: Medium, 1: Low
    delivery_location: str # Target node in delivery graph
```

---

## F. Graph Design

### 1. Nodes (Vertices $V$)
Represent discrete physical geographic points:
* **Depot (Node 0)**: The central warehouse where the vehicle starts and returns.
* **Customer Locations ($L_1, L_2, \dots, L_m$)**: Geographic recipient locations associated with parcel destinations.

### 2. Edges ($E$)
Represent physical bidirectional road corridors directly connecting adjacent junctions or locations.

### 3. Edge Weights ($W$)
Represent physical road distances in kilometers (or transit times in minutes). All weights are strictly non-negative ($w(u, v) \ge 0$), satisfying Dijkstra's algorithm requirements.

### 4. Graph Representation: Adjacency List
* **Chosen Representation**: **Adjacency List** using a hash map:
  $$\text{Graph} = \{u: [(v_1, w_1), (v_2, w_2), \dots]\}$$
* **Why Suitable**:
  * **Memory Efficiency**: Real-world city road graphs are planar and sparse ($E \ll V^2$), where vertices typically have a degree of 3 to 5. An Adjacency List requires $\Theta(V + E)$ space, compared to $\Theta(V^2)$ wasted space in an Adjacency Matrix.
  * **Algorithmic Efficiency**: During Dijkstra's algorithm, scanning only adjacent outgoing edges takes $O(\text{deg}(u))$ rather than checking all $|V|$ matrix columns.

---

## G. Algorithm Selection

### 1. Sorting (Merge Sort)
* **Purpose**: Prioritizes parcels according to customer urgency and business rules.
* **Input**: Unordered list of $n$ `Parcel` objects.
* **Output**: Deterministically sorted list of $n$ `Parcel` objects.
* **Why it is Used**:
  * Guarantees $O(n \log n)$ time in all cases (unlike Quick Sort which can degrade to $O(n^2)$).
  * Stable sort: Preserves the relative arrival order of parcels with identical priority metrics.
  * Standard DAA Divide-and-Conquer paradigm.
* **Expected Complexity**: Time: $O(n \log n)$ | Space: $O(n)$

### 2. 0/1 Knapsack using Dynamic Programming
* **Purpose**: Selects the optimal subset of complete parcels that maximizes total profit without exceeding courier weight limit $W_{max}$.
* **Input**: Array of parcel weights $W$, values $V$, item count $n$, vehicle capacity $W_{max}$.
* **Output**: Maximum achievable value and list of selected `Parcel` objects (via table backtracking).
* **Why it is Used**:
  * Parcels are atomic; fractional delivery is invalid.
  * Greedy value/weight heuristics fail to find the global optimum for discrete items.
  * DP explores overlapping subproblems and optimal substructure in pseudo-polynomial time.
* **Expected Complexity**: Time: $\Theta(n \cdot W_{max})$ | Space: $\Theta(n \cdot W_{max})$

### 3. Dijkstra's Algorithm
* **Purpose**: Computes single-source shortest paths on the road graph with non-negative edge weights.
* **Input**: Road graph $G = (V, E)$ as an Adjacency List; source node $s \in V$.
* **Output**: Shortest distances dictionary $\text{dist}$ and predecessor map $\text{parent}$ for path reconstruction.
* **Why it is Used**:
  * City road networks have intermediate intersections; direct streets do not connect all customer pairs.
  * Provides true physical shortest paths and distances for tour sequencing.
* **Expected Complexity**: Time: $O((V + E) \log V)$ using a Binary Min-Heap | Space: $O(V + E)$

### 4. Nearest-Neighbor TSP Approximation
* **Purpose**: Sequences the selected delivery stops into an efficient closed-loop delivery tour starting and ending at the depot.
* **Input**: Set of active stops $S = \{\text{Depot}\} \cup \{\text{destinations of selected parcels}\}$ and pairwise shortest road distances from Dijkstra.
* **Output**: Ordered delivery sequence $[\text{Depot}, s_1, s_2, \dots, s_k, \text{Depot}]$ and total tour distance.
* **Why it is Used**:
  * Exact TSP is NP-hard ($O(k!)$ brute force, $O(k^2 2^k)$ Held-Karp).
  * Nearest-Neighbor provides an effective, fast $O(k^2)$ greedy approximation suitable for practical dispatching.
* **Expected Complexity**: Time: $O(k^2)$ where $k \le n$ is the number of stops | Space: $O(k)$

---

## H. System Architecture

### Text-Based Architecture Diagram
```
+-------------------------------------------------------------+
|                     1. Parcel Input                         |
|  (Candidate Parcels List + Vehicle Weight Limit W_max)      |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                        2. Sorting                           |
|       (Merge Sort by Priority, Deadline, Value/Weight)      |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                  3. 0/1 Knapsack / DP                       |
|    (Maximize Sum(Value) subject to Sum(Weight) <= W_max)    |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                    4. Selected Parcels                      |
|            (Optimal subset of parcels to dispatch)          |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                   5. Delivery Locations                     |
|           (Extract unique target stops K + Depot)           |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                          6. Graph                           |
|         (Road Network Adjacency List: G = (V, E, W))        |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                7. Nearest-Neighbor TSP                      |
|        (Decides: "WHICH delivery location to visit next?")  |
+-------------------------------------------------------------+
                              ▲
                              │ Distance queries: dist(u, v)
                              ▼
+-------------------------------------------------------------+
|               8. Dijkstra Shortest Paths                    |
|   (Determines: "WHAT is the shortest road path to that stop?)|
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                      9. Final Route                         |
|    (Ordered Tour: Depot -> Stop 1 -> ... -> Stop k -> Depot)|
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                       10. Results                           |
|      (Delivery Manifest, Total Distance, Utilization %)     |
+-------------------------------------------------------------+
```

### Clarifying the TSP $\leftrightarrow$ Dijkstra Relationship
* **Nearest-Neighbor TSP** is the **High-Level Route Strategist**: It solves the sequencing question *"Which customer should the courier visit next?"* by looking at remaining candidates greedily.
* **Dijkstra's Algorithm** is the **Low-Level Physical Navigator**: It solves the spatial routing question *"What is the actual shortest physical road path and road distance to reach that customer?"*
* Without Dijkstra, Nearest-Neighbor cannot know the true distance between two non-adjacent street locations. Without Nearest-Neighbor, Dijkstra only finds point-to-point paths but cannot order a multi-stop delivery schedule.

---

## I. Data Flow

1. **Parcel Data $\to$ Sorting**: Raw parcel records enter the Merge Sort module, which orders them deterministically using `(-priority, deadline, -value/weight, parcel_id)`.
2. **Sorted Parcels $\to$ 0/1 Knapsack**: Prioritized parcel weights, values, and vehicle capacity $W_{max}$ populate the 2D DP array $DP[i][w]$.
3. **0/1 Knapsack $\to$ Selected Parcels**: Backtracking from $DP[n][W_{max}]$ extracts the exact optimal subset of parcels to be loaded onto the vehicle.
4. **Selected Parcels $\to$ Delivery Locations**: Destination attributes of selected parcels are filtered to extract unique stop vertex IDs: $S = \{\text{Depot}\} \cup \{\text{location}(p) \mid p \in \text{selected}\}$.
5. **Delivery Locations $\to$ Graph & Dijkstra**: Active stops $S$ query the road network adjacency list. Dijkstra runs from each active stop to produce pairwise shortest distances and predecessor trees.
6. **Dijkstra $\to$ Nearest-Neighbor TSP**: The pairwise shortest distances feed the Nearest-Neighbor heuristic, which greedily selects the closest unvisited stop until all are visited and returns to the depot.
7. **TSP Sequence $\to$ Final Route & Results**: The stop sequence is expanded using Dijkstra predecessor trees into full turn-by-turn road paths, mapped against delivered parcels, and compiled into the final route schedule and metrics.

---

## J. High-Level Pseudocode

### 1. Sorting Logic (Merge Sort)
```text
FUNCTION PrioritizeParcels(parcels):
    IF LENGTH(parcels) <= 1 THEN RETURN parcels
    mid = LENGTH(parcels) / 2
    left = PrioritizeParcels(parcels[0..mid])
    right = PrioritizeParcels(parcels[mid..end])
    RETURN Merge(left, right)
END FUNCTION

FUNCTION Merge(left, right):
    result = EMPTY_LIST
    WHILE left is NOT EMPTY and right is NOT EMPTY:
        IF CompareKey(left[0]) <= CompareKey(right[0]) THEN
            result.APPEND(left.POP_FIRST())
        ELSE
            result.APPEND(right.POP_FIRST())
        END IF
    END WHILE
    result.EXTEND(left)
    result.EXTEND(right)
    RETURN result
END FUNCTION
```

### 2. 0/1 Knapsack DP Logic
```text
FUNCTION SelectParcelsKnapsack(parcels, W_max):
    n = LENGTH(parcels)
    INITIALIZE table DP[0..n][0..W_max] WITH 0

    FOR i FROM 1 TO n:
        w_i = parcels[i - 1].weight
        v_i = parcels[i - 1].value
        FOR w FROM 0 TO W_max:
            IF w_i <= w THEN
                DP[i][w] = MAX(DP[i - 1][w], DP[i - 1][w - w_i] + v_i)
            ELSE
                DP[i][w] = DP[i - 1][w]
            END IF
        END FOR
    END FOR

    // Backtracking to find selected parcels
    selected = EMPTY_LIST
    current_w = W_max
    FOR i FROM n DOWNTO 1:
        IF DP[i][current_w] != DP[i - 1][current_w] THEN
            selected.APPEND(parcels[i - 1])
            current_w = current_w - parcels[i - 1].weight
        END IF
    END FOR
    REVERSE(selected)

    RETURN selected, DP[n][W_max]
END FUNCTION
```

### 3. Dijkstra's Algorithm Logic
```text
FUNCTION Dijkstra(graph, source):
    INITIALIZE dist[v] = INFINITY, parent[v] = NULL FOR ALL v IN graph.vertices
    dist[source] = 0

    INITIALIZE min_heap PQ
    PQ.PUSH((0, source))

    WHILE PQ is NOT EMPTY:
        (current_dist, u) = PQ.POP_MIN()

        IF current_dist > dist[u] THEN CONTINUE

        FOR EACH (v, weight) IN graph.adjacency_list[u]:
            IF dist[u] + weight < dist[v] THEN
                dist[v] = dist[u] + weight
                parent[v] = u
                PQ.PUSH((dist[v], v))
            END IF
        END FOR
    END WHILE

    RETURN dist, parent
END FUNCTION
```

### 4. Nearest-Neighbor TSP Logic
```text
FUNCTION NearestNeighborTSP(stops, distance_matrix, start_node):
    unvisited = SET(stops) \ {start_node}
    tour = [start_node]
    current = start_node
    total_distance = 0

    WHILE unvisited is NOT EMPTY:
        nearest_stop = NULL
        min_dist = INFINITY

        FOR EACH candidate IN unvisited:
            IF distance_matrix[current][candidate] < min_dist THEN
                min_dist = distance_matrix[current][candidate]
                nearest_stop = candidate
            END IF
        END FOR

        tour.APPEND(nearest_stop)
        total_distance = total_distance + min_dist
        unvisited.REMOVE(nearest_stop)
        current = nearest_stop
    END WHILE

    // Return to depot
    total_distance = total_distance + distance_matrix[current][start_node]
    tour.APPEND(start_node)

    RETURN tour, total_distance
END FUNCTION
```

---

## K. Small Concrete Example

### 1. Setup
* **Vehicle Capacity**: $W_{max} = 10\text{ kg}$
* **Depot**: Location `Depot`
* **Candidate Parcels (4 items)**:
  * $P_1$: Weight = $4\text{ kg}$, Value = $\$40$, Deadline = Slot 1, Priority = 3 (High), Destination = $L_1$
  * $P_2$: Weight = $5\text{ kg}$, Value = $\$35$, Deadline = Slot 2, Priority = 2 (Med), Destination = $L_2$
  * $P_3$: Weight = $6\text{ kg}$, Value = $\$50$, Deadline = Slot 1, Priority = 3 (High), Destination = $L_3$
  * $P_4$: Weight = $7\text{ kg}$, Value = $\$45$, Deadline = Slot 3, Priority = 1 (Low), Destination = $L_2$

### 2. Sorting Prioritization
Sorting key `(-priority, deadline, -value/weight, parcel_id)` produces:
1. $P_1$ (Priority 3, Deadline 1, Ratio = 10.0) $\to$ **1st**
2. $P_3$ (Priority 3, Deadline 1, Ratio = 8.33) $\to$ **2nd**
3. $P_2$ (Priority 2, Deadline 2, Ratio = 7.00) $\to$ **3rd**
4. $P_4$ (Priority 1, Deadline 3, Ratio = 6.43) $\to$ **4th**

### 3. 0/1 Knapsack Selection ($W_{max} = 10\text{ kg}$)
* Evaluates combinations:
  * Take $P_1$ (4 kg, \$40) + $P_3$ (6 kg, \$50): Total Weight = $10\text{ kg}$, Total Value = **\$90**
  * Take $P_1$ (4 kg, \$40) + $P_2$ (5 kg, \$35): Total Weight = $9\text{ kg}$, Total Value = $\$75$
  * Take $P_2$ (5 kg, \$35) + $P_3$ (6 kg, \$50): $11\text{ kg} > 10\text{ kg}$ (Infeasible)
* **DP Result**: Parcels $\{P_1, P_3\}$ selected ($10\text{ kg}$, \$90 value, 100% capacity utilization).

### 4. Active Delivery Locations
Active stops to visit: $\{\text{Depot}, L_1, L_3\}$.

### 5. Road Network & Dijkstra Distances
Road segments:
* `Depot` $\leftrightarrow L_1$: $3\text{ km}$
* `Depot` $\leftrightarrow L_2$: $2\text{ km}$
* $L_1 \leftrightarrow L_2$: $2\text{ km}$
* $L_2 \leftrightarrow L_3$: $3\text{ km}$
* $L_1 \leftrightarrow L_3$: $4\text{ km}$

**Dijkstra Shortest Paths**:
* `Depot` to $L_1 = 3\text{ km}$
* `Depot` to $L_3 = 5\text{ km}$ (`Depot` $\to L_2 \to L_3$)
* $L_1$ to $L_3 = 4\text{ km}$ (direct)
* $L_3$ to `Depot` = $5\text{ km}$ ($L_3 \to L_2 \to \text{Depot}$)

### 6. Nearest-Neighbor Tour Construction
1. **Start at `Depot`**: Unvisited: $\{L_1, L_3\}$. $\text{dist}(\text{Depot}, L_1)=3$, $\text{dist}(\text{Depot}, L_3)=5$. Nearest is **$L_1$** ($3\text{ km}$).
2. **At $L_1$**: Unvisited: $\{L_3\}$. $\text{dist}(L_1, L_3)=4$. Nearest is **$L_3$** ($4\text{ km}$).
3. **At $L_3$**: Unvisited: $\emptyset$. Return to `Depot`: $\text{dist}(L_3, \text{Depot}) = 5\text{ km}$.

### 7. Final Itinerary
$$\text{Depot} \xrightarrow{3\text{ km}} L_1 \xrightarrow{4\text{ km}} L_3 \xrightarrow{5\text{ km}} \text{Depot}$$
* **Total Distance**: $12\text{ km}$
* **Parcels Delivered**: $P_1$ at $L_1$, $P_3$ at $L_3$
* **Total Profit**: $\$90$
* **Vehicle Utilization**: $100\%$ ($10/10\text{ kg}$)

---

## L. Complexity Table

| Algorithm | Role / Purpose | Expected Time Complexity | Expected Space Complexity |
| :--- | :--- | :--- | :--- |
| **Merge Sort** | Deterministic parcel prioritization by urgency & value | $O(n \log n)$ | $O(n)$ |
| **0/1 Knapsack (DP)** | Global optimal discrete parcel selection under capacity | $\Theta(n \cdot W_{max})$ | $\Theta(n \cdot W_{max})$ |
| **Dijkstra's Algorithm** | Single-source shortest path calculation on road graph | $O((V + E) \log V)$ | $O(V + E)$ |
| **Nearest-Neighbor TSP**| Greedy delivery stop sequencing & tour construction | $O(k^2)$ ($k \le n$ stops) | $O(k)$ |

*Notation: $n$ = candidate parcels count, $W_{max}$ = vehicle weight capacity, $V$ = road network intersections, $E$ = road segments, and $k$ = number of unique delivery stops selected ($k \le n$).*
