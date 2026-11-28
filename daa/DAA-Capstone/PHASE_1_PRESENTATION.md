# Phase 1 Presentation Outline & Viva Guide
## Mini-Courier Planner (College DAA Capstone Project)

---

## Part 1: Presentation Slides Outline

### Slide 1: Project Title
* **Project Name**: Mini-Courier Planner
* **Domain**: Design and Analysis of Algorithms (DAA) Capstone Project
* **Core Theme**: Intelligent Last-Mile Courier Planning using Algorithmic Optimization

### Slide 2: Problem Statement
* Delivery couriers face a daily operational challenge: a vehicle has a strict weight capacity ($W_{max}$), but customer demand exceeds this limit.
* Simultaneously, traveling through city streets incurs fuel and time costs depending on the route taken.
* The system must select the highest-value packages to dispatch and determine the shortest delivery tour through the road network.

### Slide 3: Objectives
1. Enforce customer delivery urgency via deterministic multi-key sorting.
2. Maximize total delivery value within vehicle weight limits using 0/1 Knapsack Dynamic Programming.
3. Model urban roads realistically using a weighted graph (Adjacency List).
4. Find true shortest road paths using Dijkstra's algorithm.
5. Generate an efficient closed-loop delivery tour using the Nearest-Neighbor TSP heuristic.

### Slide 4: Input
1. **Candidate Parcels**: List of packages with ID, weight, value, deadline, priority, and destination.
2. **Vehicle Payload Limit**: Maximum capacity $W_{max}$ (kg).
3. **Depot Location**: Central warehouse origin/return point.
4. **Road Network Graph**: Graph $G = (V, E, W)$ with intersections, streets, and non-negative road distances.

### Slide 5: Output
1. **Prioritized Parcel Manifest**: Urgency-sorted parcel candidate list.
2. **Selected Parcel Manifest**: Optimal subset of packages loaded onto the vehicle.
3. **Turn-by-Turn Delivery Route**: Sequenced stops ($\text{Depot} \to \text{Stop}_1 \to \dots \to \text{Depot}$) with intermediate street paths.
4. **Trip Performance Metrics**: Total kilometers traveled, capacity utilization %, and total revenue.

### Slide 6: Parcel Design
Six essential attributes per parcel:
* `parcel_id` (`str`): Unique tracking ID.
* `weight` (`int`): Physical mass in kg (constrained by $W_{max}$).
* `value` (`int`): Monetary fee or utility reward (maximized by DP).
* `deadline` (`int`): Time window slot ($1 = \text{Urgent morning}$).
* `priority` (`int`): Customer tier ($3 = \text{High}, 2 = \text{Medium}, 1 = \text{Low}$).
* `delivery_location` (`str`): Target destination graph node.

### Slide 7: Graph Design
* **Nodes ($V$)**: Depot (Node 0) and customer delivery locations.
* **Edges ($E$)**: Bidirectional street segments connecting adjacent locations.
* **Weights ($W$)**: Non-negative road distance in kilometers ($w \ge 0$).
* **Representation**: **Adjacency List** ($O(V + E)$ space, optimal for sparse urban street grids).

### Slide 8: Algorithm Selection
1. **Merge Sort**: Stable $O(n \log n)$ prioritization by priority, deadline, and value density.
2. **0/1 Knapsack (DP)**: $\Theta(n \cdot W_{max})$ optimal discrete item selection without splitting parcels.
3. **Dijkstra's Algorithm**: $O((V + E) \log V)$ single-source shortest paths on weighted road graph using min-heap.
4. **Nearest-Neighbor TSP**: $O(k^2)$ greedy approximation heuristic for route sequencing.

### Slide 9: System Architecture
* **Text Flow**:
  $$\text{Input} \to \text{Sorting} \to \text{0/1 Knapsack} \to \text{Selected Parcels} \to \text{Delivery Graph} \to \text{TSP Route} \leftrightarrow \text{Dijkstra} \to \text{Final Route} \to \text{Results}$$
* **TSP $\leftrightarrow$ Dijkstra Synergy**:
  * Nearest-Neighbor TSP decides **"WHICH customer to visit next"**.
  * Dijkstra's algorithm determines **"HOW to get there via the shortest road path"**.

### Slide 10: Concrete Example
* **Vehicle Capacity**: $W_{max} = 10\text{ kg}$.
* **Candidate Parcels**: 4 parcels ($P_1$: 4kg/\$40, $P_2$: 5kg/\$35, $P_3$: 6kg/\$50, $P_4$: 7kg/\$45).
* **Sorting**: Orders by urgency $\to [P_1, P_3, P_2, P_4]$.
* **0/1 Knapsack**: Selects $\{P_1, P_3\}$ (Weight = $10\text{ kg}$, Value = $\$90$, 100% capacity utilization).
* **Dijkstra + TSP Route**:
  $$\text{Depot} \xrightarrow{3\text{ km}} L_1 \xrightarrow{4\text{ km}} L_3 \xrightarrow{5\text{ km}} \text{Depot}$$
* **Total Road Distance**: $12\text{ km}$.

### Slide 11: Complexity Summary Table

| Algorithm | Purpose | Expected Time Complexity | Expected Space Complexity |
| :--- | :--- | :--- | :--- |
| **Merge Sort** | Deterministic parcel prioritization | $O(n \log n)$ | $O(n)$ |
| **0/1 Knapsack (DP)** | Optimal parcel selection under capacity | $\Theta(n \cdot W_{max})$ | $\Theta(n \cdot W_{max})$ |
| **Dijkstra's Algorithm** | Single-source shortest path finding | $O((V + E) \log V)$ | $O(V + E)$ |
| **Nearest-Neighbor TSP**| Greedy delivery route sequencing | $O(k^2)$ ($k \le n$ stops) | $O(k)$ |

### Slide 12: Future Implementation Plan
* **Phase 2**: Parcel data models, dataset loader, and Merge Sort prioritization module.
* **Phase 3**: 0/1 Knapsack Dynamic Programming engine and backtracking item recovery.
* **Phase 4**: Graph Adjacency List class, Dijkstra with min-heap, and Nearest-Neighbor TSP tour builder.
* **Phase 5**: Pipeline integration, comprehensive unit testing, and interactive Jupyter demonstration notebook.

---

## Part 2: Phase-1 Viva Preparation (18 High-Yield 2-Mark Answers)

**Q1: What is your project?**  
*Answer*: The Mini-Courier Planner is an algorithmic logistics planning system that selects the most valuable subset of parcels fitting a delivery vehicle's payload limit and computes the shortest road route to deliver them and return to the depot.

**Q2: What problem does it solve?**  
*Answer*: It solves the Last-Mile Delivery Problem by tackling two challenges simultaneously: discrete resource allocation under vehicle weight constraints and spatial route optimization across an urban road network.

**Q3: What are the inputs?**  
*Answer*: A list of candidate parcels with weights, values, deadlines, priorities, and destinations; the courier's maximum carrying capacity $W_{max}$; and a weighted road network graph with the depot location.

**Q4: What are the outputs?**  
*Answer*: A prioritized parcel list, the optimal subset of selected parcels, the turn-by-turn road delivery route, and operational metrics including total distance traveled and capacity utilization.

**Q5: Why did you choose sorting?**  
*Answer*: Sorting prioritizes candidate packages based on urgency—specifically customer priority tier and delivery deadline—guaranteeing that critical parcels are ranked first with deterministic tie-breaking.

**Q6: Why did you choose 0/1 Knapsack?**  
*Answer*: The courier has a strict vehicle weight limit and packages are indivisible discrete items. 0/1 Knapsack mathematically maximizes total delivery value without exceeding the vehicle's capacity.

**Q7: Why Dynamic Programming?**  
*Answer*: 0/1 Knapsack possesses optimal substructure and overlapping subproblems. Dynamic programming checks all sub-capacity combinations systematically in $\Theta(n \cdot W_{max})$ time without redundant recalculations.

**Q8: Why not Fractional Knapsack?**  
*Answer*: Fractional Knapsack uses a greedy heuristic assuming items can be divided into arbitrary fractions. Courier packages cannot be cut in pieces, and greedy ratio choices can lead to suboptimal or invalid loads for discrete items.

**Q9: What is a graph in your project?**  
*Answer*: The graph models the physical road network of the delivery territory, capturing streets, intersections, distances, and geographic connectivity.

**Q10: What are nodes and edges?**  
*Answer*: Nodes (vertices) represent physical locations such as the central depot and customer delivery addresses; edges represent the direct road segments connecting adjacent locations.

**Q11: Why Dijkstra?**  
*Answer*: Real road networks consist of interconnected streets where direct paths between customers rarely exist. Dijkstra computes the true minimum road distance and intermediate intersections on graphs with non-negative road weights.

**Q12: What does Dijkstra produce?**  
*Answer*: It produces an array of shortest road distances from a source location to all reachable nodes, along with a predecessor tree to reconstruct the exact turn-by-turn street path.

**Q13: What is TSP?**  
*Answer*: The Traveling Salesperson Problem (TSP) is the challenge of finding the minimum-distance route that visits a set of delivery locations exactly once and returns to the starting depot.

**Q14: Why are we using Nearest-Neighbor?**  
*Answer*: Exact TSP is NP-hard and requires exponential time ($O(k!)$ or $O(k^2 2^k)$). Nearest-Neighbor is an efficient $O(k^2)$ greedy approximation heuristic that provides a practical, real-time delivery sequence.

**Q15: How do TSP and Dijkstra work together?**  
*Answer*: Nearest-Neighbor TSP acts as the high-level strategist deciding *which customer to visit next*, while Dijkstra acts as the low-level physical navigator computing the *true shortest road path and distance* to reach that customer.

**Q16: What happens after parcels are selected?**  
*Answer*: The system extracts the unique delivery locations of the selected parcels, pairs them with the depot, and invokes the routing engine (Dijkstra and TSP) to generate the driving tour.

**Q17: What is the overall project flow?**  
*Answer*: Raw parcels $\to$ Merge Sort prioritization $\to$ 0/1 Knapsack DP selection $\to$ Location extraction $\to$ Road graph traversal $\to$ Nearest-Neighbor TSP sequencing $\leftrightarrow$ Dijkstra shortest paths $\to$ Final Delivery Route.

**Q18: What are the expected complexities?**  
*Answer*: Merge Sort runs in $O(n \log n)$ time; 0/1 Knapsack runs in $\Theta(n \cdot W_{max})$ time; Dijkstra runs in $O((V + E) \log V)$ time with a min-heap; and Nearest-Neighbor TSP runs in $O(k^2)$ time.
