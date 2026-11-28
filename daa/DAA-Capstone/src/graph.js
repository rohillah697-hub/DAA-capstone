/**
 * MINI COURIER PLANNER — Delivery Network Graph & Spatial Routing Engine
 * Design & Analysis of Algorithms Capstone Project
 *
 * Implements:
 * 1. Weighted, Undirected Graph Model using Adjacency List G = (V, E, W)
 * 2. Graph Data Validation (Strictly non-negative weights, non-empty nodes, duplicate filtering)
 * 3. Min-Heap Priority Queue with Deterministic Tie-Breaking
 * 4. Dijkstra's Single-Source Shortest-Path Algorithm: O((V + E) log V)
 * 5. Shortest Path Reconstruction via Predecessor Tracking
 * 6. Nearest-Neighbor TSP Tour Approximation Heuristic: O(k · (V + E) log V)
 * 7. Leg-by-leg Road Breakdown & Cumulative Mileage Computation
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.CourierGraph = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    // =========================================================================
    // 1. DEFAULT CANONICAL ROAD NETWORK (datasets/sample_graph.csv)
    // =========================================================================
    const DEFAULT_NETWORK = {
        nodes: [
            { id: 'Depot', name: 'Central Logistics Hub (Origin/Return)', type: 'depot', x: 230, y: 40 },
            { id: 'C1', name: 'Customer Zone 1 (North Corridor)', type: 'customer', x: 80, y: 90 },
            { id: 'C2', name: 'Customer Zone 2 (Central Avenue)', type: 'customer', x: 230, y: 110 },
            { id: 'C3', name: 'Customer Zone 3 (East Industrial)', type: 'customer', x: 350, y: 150 },
            { id: 'C4', name: 'Customer Zone 4 (South Residential)', type: 'customer', x: 110, y: 180 },
            { id: 'C5', name: 'Customer Zone 5 (Outer Bypass/Ring)', type: 'customer', x: 380, y: 70 }
        ],
        edges: [
            { source: 'Depot', target: 'C1', weight: 4.0, road: 'North Corridor' },
            { source: 'Depot', target: 'C2', weight: 2.0, road: 'Central Avenue' },
            { source: 'Depot', target: 'C5', weight: 6.0, road: 'Eastern Ring Road' },
            { source: 'C1', target: 'C2', weight: 2.0, road: 'Crossway Boulevard' },
            { source: 'C1', target: 'C4', weight: 2.0, road: 'West Arterial' },
            { source: 'C2', target: 'C3', weight: 3.0, road: 'Market Expressway' },
            { source: 'C2', target: 'C4', weight: 4.0, road: 'Midtown Link' },
            { source: 'C3', target: 'C4', weight: 4.0, road: 'South Connector' },
            { source: 'C3', target: 'C5', weight: 3.0, road: 'Harbor Passage' },
            { source: 'C4', target: 'C5', weight: 5.0, road: 'Outer Bypass' }
        ]
    };

    // =========================================================================
    // 2. BINARY MIN-HEAP PRIORITY QUEUE (Deterministic Tie-Breaking)
    // =========================================================================
    class MinHeap {
        constructor() {
            this.heap = [];
        }

        size() {
            return this.heap.length;
        }

        isEmpty() {
            return this.heap.length === 0;
        }

        insert(item) {
            // item = { node: string, dist: number }
            this.heap.push(item);
            this._bubbleUp(this.heap.length - 1);
        }

        extractMin() {
            if (this.heap.length === 0) return null;
            if (this.heap.length === 1) return this.heap.pop();

            const min = this.heap[0];
            this.heap[0] = this.heap.pop();
            this._sinkDown(0);
            return min;
        }

        _compare(a, b) {
            if (a.dist !== b.dist) {
                return a.dist - b.dist;
            }
            // Deterministic Tie-Breaker: Alphabetical Node ID
            return a.node.localeCompare(b.node);
        }

        _bubbleUp(idx) {
            while (idx > 0) {
                const parentIdx = Math.floor((idx - 1) / 2);
                if (this._compare(this.heap[idx], this.heap[parentIdx]) < 0) {
                    const temp = this.heap[idx];
                    this.heap[idx] = this.heap[parentIdx];
                    this.heap[parentIdx] = temp;
                    idx = parentIdx;
                } else {
                    break;
                }
            }
        }

        _sinkDown(idx) {
            const length = this.heap.length;
            while (true) {
                let smallest = idx;
                const left = 2 * idx + 1;
                const right = 2 * idx + 2;

                if (left < length && this._compare(this.heap[left], this.heap[smallest]) < 0) {
                    smallest = left;
                }
                if (right < length && this._compare(this.heap[right], this.heap[smallest]) < 0) {
                    smallest = right;
                }

                if (smallest !== idx) {
                    const temp = this.heap[idx];
                    this.heap[idx] = this.heap[smallest];
                    this.heap[smallest] = temp;
                    idx = smallest;
                } else {
                    break;
                }
            }
        }
    }

    // =========================================================================
    // 3. GRAPH VALIDATION & ADJACENCY LIST BUILDER
    // =========================================================================

    /**
     * Validate graph structure, node definitions, and edge attributes.
     * Enforces:
     * - Non-empty node IDs
     * - Weights must be strictly positive (> 0)
     * - Negative weights are strictly rejected (Dijkstra non-negativity constraint)
     * - Rejects self-loops
     */
    function validateGraph(nodes, edges) {
        if (!edges && nodes && typeof nodes === 'object' && !Array.isArray(nodes)) {
            edges = nodes.edges;
            nodes = nodes.nodes;
        }

        const errors = [];
        const nodeSet = new Set();

        if (Array.isArray(nodes)) {
            nodes = nodes.map(n => typeof n === 'string' ? { id: n, name: n } : n);
        }

        if (!Array.isArray(nodes) || nodes.length === 0) {
            errors.push('Graph must contain at least one location node.');
            return { isValid: false, errors, cleanNodes: [], cleanEdges: [] };
        }

        const cleanNodes = [];
        nodes.forEach((n, idx) => {
            if (!n || typeof n !== 'object') {
                errors.push(`Node at index ${idx} is not a valid object.`);
                return;
            }
            const id = String(n.id || '').trim();
            if (!id) {
                errors.push(`Node at index ${idx} has an empty or invalid ID.`);
                return;
            }
            if (nodeSet.has(id)) {
                errors.push(`Duplicate node identifier detected: "${id}".`);
                return;
            }
            nodeSet.add(id);
            cleanNodes.push({
                id,
                name: n.name || id,
                type: n.type || (id.toLowerCase().includes('depot') ? 'depot' : 'customer'),
                x: Number(n.x) || 200,
                y: Number(n.y) || 100
            });
        });

        const cleanEdges = [];
        const seenEdgeKeys = new Set();

        if (Array.isArray(edges)) {
            edges.forEach((e, idx) => {
                if (!e || typeof e !== 'object') {
                    errors.push(`Edge at index ${idx} is invalid.`);
                    return;
                }
                const src = String(e.source || '').trim();
                const tgt = String(e.target || '').trim();
                const rawWeight = Number(e.weight !== undefined ? e.weight : e.distance_km);

                if (!src || !tgt) {
                    errors.push(`Edge at index ${idx} has missing source or target.`);
                    return;
                }
                if (!nodeSet.has(src)) {
                    errors.push(`Edge at index ${idx} references unknown source node "${src}".`);
                    return;
                }
                if (!nodeSet.has(tgt)) {
                    errors.push(`Edge at index ${idx} references unknown target node "${tgt}".`);
                    return;
                }
                if (src === tgt) {
                    errors.push(`Edge at index ${idx} is an invalid self-loop on node "${src}".`);
                    return;
                }

                if (isNaN(rawWeight)) {
                    errors.push(`Edge between "${src}" and "${tgt}" has non-numeric weight.`);
                    return;
                }
                if (rawWeight < 0) {
                    errors.push(`Negative edge weight (${rawWeight} km) between "${src}" and "${tgt}" is prohibited for Dijkstra.`);
                    return;
                }
                if (rawWeight === 0) {
                    errors.push(`Edge weight between "${src}" and "${tgt}" must be strictly greater than 0 km.`);
                    return;
                }

                // Canonical undirected key: "A--B" where A < B
                const edgeKey = src < tgt ? `${src}--${tgt}` : `${tgt}--${src}`;
                if (seenEdgeKeys.has(edgeKey)) {
                    // Duplicate undirected edge: keep the one with smaller weight
                    const existingIdx = cleanEdges.findIndex(x => {
                        const k = x.source < x.target ? `${x.source}--${x.target}` : `${x.target}--${x.source}`;
                        return k === edgeKey;
                    });
                    if (existingIdx !== -1 && rawWeight < cleanEdges[existingIdx].weight) {
                        cleanEdges[existingIdx].weight = rawWeight;
                        cleanEdges[existingIdx].road = e.road || e.road_name || cleanEdges[existingIdx].road;
                    }
                    return;
                }
                seenEdgeKeys.add(edgeKey);

                cleanEdges.push({
                    source: src,
                    target: tgt,
                    weight: Number(rawWeight.toFixed(2)),
                    road: String(e.road || e.road_name || `${src}-${tgt} Road`).trim()
                });
            });
        }

        return {
            isValid: errors.length === 0,
            errors,
            cleanNodes,
            cleanEdges
        };
    }

    /**
     * Build bidirectional Adjacency List from validated nodes and edges.
     * Adjacency list: adj[u] = [ { node: v, weight: w, road: road_name }, ... ]
     */
    function buildAdjacencyList(nodes = DEFAULT_NETWORK.nodes, edges = DEFAULT_NETWORK.edges) {
        if (!edges && nodes && typeof nodes === 'object' && !Array.isArray(nodes)) {
            edges = nodes.edges;
            nodes = nodes.nodes;
        }
        const validation = validateGraph(nodes, edges);
        if (!validation.isValid) {
            throw new Error(`Graph validation failed: ${validation.errors.join('; ')}`);
        }

        const adj = {};
        const nodeMap = {};

        validation.cleanNodes.forEach(n => {
            adj[n.id] = [];
            nodeMap[n.id] = n;
        });

        validation.cleanEdges.forEach(e => {
            adj[e.source].push({ node: e.target, weight: e.weight, road: e.road });
            adj[e.target].push({ node: e.source, weight: e.weight, road: e.road });
        });

        // Sort neighbor lists for deterministic traversal
        Object.keys(adj).forEach(nodeId => {
            adj[nodeId].sort((a, b) => {
                if (a.weight !== b.weight) return a.weight - b.weight;
                return a.node.localeCompare(b.node);
            });
        });

        return {
            nodes: validation.cleanNodes,
            edges: validation.cleanEdges,
            nodeMap,
            adj,
            nodeCount: validation.cleanNodes.length,
            edgeCount: validation.cleanEdges.length
        };
    }

    /**
     * Parse graph from CSV text format (source,target,distance_km,road_name)
     */
    function parseGraphCSV(csvText, existingNodes = DEFAULT_NETWORK.nodes) {
        const lines = csvText.trim().split('\n');
        if (lines.length < 2) {
            throw new Error('CSV does not contain header and edge rows.');
        }

        const parsedEdges = [];
        const detectedNodes = new Set();

        for (let i = 1; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;
            const parts = line.split(',').map(s => s.trim());
            if (parts.length >= 3) {
                const src = parts[0];
                const tgt = parts[1];
                const dist = parseFloat(parts[2]);
                const road = parts[3] || `${src}-${tgt} Connector`;
                detectedNodes.add(src);
                detectedNodes.add(tgt);
                parsedEdges.push({ source: src, target: tgt, weight: dist, road });
            }
        }

        // Merge detected nodes with existing coordinate metadata if available
        const nodeMap = new Map((existingNodes || []).map(n => [n.id, n]));
        const mergedNodes = [];
        let autoCoordIndex = 0;

        detectedNodes.forEach(id => {
            if (nodeMap.has(id)) {
                mergedNodes.push(nodeMap.get(id));
            } else {
                mergedNodes.push({
                    id,
                    name: id.toLowerCase().includes('depot') ? 'Central Depot' : `Customer Zone ${id}`,
                    type: id.toLowerCase().includes('depot') ? 'depot' : 'customer',
                    x: 60 + (autoCoordIndex % 4) * 100,
                    y: 50 + Math.floor(autoCoordIndex / 4) * 70
                });
                autoCoordIndex++;
            }
        });

        return buildAdjacencyList(mergedNodes, parsedEdges);
    }

    // =========================================================================
    // 4. DIJKSTRA'S SHORTEST-PATH ALGORITHM
    // =========================================================================

    /**
     * Compute single-source shortest paths from sourceNode to all reachable nodes
     * using an Adjacency List and a Binary Min-Heap Priority Queue.
     *
     * Complexity:
     * - Time: O((V + E) log V)
     * - Space: O(V) for distances, predecessors, visited set, and min-heap.
     *
     * @param {Object} graph - Graph object returned by buildAdjacencyList
     * @param {string} sourceNode - Starting node ID
     * @returns {Object} Complete shortest distance map, paths, predecessors, and metrics
     */
    function dijkstraShortestPath(graph, sourceNode) {
        if (graph && !graph.adj && graph.nodes) {
            graph = buildAdjacencyList(graph.nodes, graph.edges);
        }

        if (!graph || !graph.adj) {
            throw new Error('Invalid graph object provided to dijkstraShortestPath.');
        }

        const src = String(sourceNode || '').trim();
        if (!graph.adj[src]) {
            return {
                source: src,
                isValidSource: false,
                error: `Source node "${src}" does not exist in the delivery network.`,
                distances: {},
                paths: {},
                predecessors: {},
                reachableNodes: [],
                unreachableNodes: Object.keys(graph.adj),
                executionMetrics: { nodeCount: 0, edgeCount: 0, heapOperations: 0, relaxationCount: 0 }
            };
        }

        const distances = {};
        const predecessors = {};
        const edgeTaken = {}; // Track the road name taken to reach each node
        const visited = new Set();
        const minHeap = new MinHeap();

        let heapOps = 0;
        let relaxations = 0;

        // Initialize all distances to Infinity, source to 0
        Object.keys(graph.adj).forEach(node => {
            distances[node] = Infinity;
            predecessors[node] = null;
            edgeTaken[node] = null;
        });

        distances[src] = 0;
        minHeap.insert({ node: src, dist: 0 });
        heapOps++;

        while (!minHeap.isEmpty()) {
            const current = minHeap.extractMin();
            heapOps++;
            const u = current.node;
            const d = current.dist;

            // Skip stale heap entry
            if (visited.has(u)) continue;
            visited.add(u);

            // Explore adjacent edges
            const neighbors = graph.adj[u] || [];
            for (let i = 0; i < neighbors.length; i++) {
                const edge = neighbors[i];
                const v = edge.node;
                const weight = edge.weight;

                if (visited.has(v)) continue;

                const candidateDist = Number((d + weight).toFixed(4));
                const currentDist = distances[v];

                // Relaxation condition: strictly shorter, OR equal distance with deterministic tie-breaker
                let shouldRelax = false;
                if (candidateDist < currentDist) {
                    shouldRelax = true;
                } else if (candidateDist === currentDist && currentDist !== Infinity) {
                    // Tie-breaker: prefer predecessor with smaller alphabetical ID
                    const existingPred = predecessors[v];
                    if (existingPred && u.localeCompare(existingPred) < 0) {
                        shouldRelax = true;
                    }
                }

                if (shouldRelax) {
                    distances[v] = candidateDist;
                    predecessors[v] = u;
                    edgeTaken[v] = edge.road;
                    minHeap.insert({ node: v, dist: candidateDist });
                    heapOps++;
                    relaxations++;
                }
            }
        }

        // Reconstruct paths from predecessor pointers
        const paths = {};
        const reachableNodes = [];
        const unreachableNodes = [];

        Object.keys(graph.adj).forEach(node => {
            if (distances[node] === Infinity) {
                paths[node] = [];
                unreachableNodes.push(node);
            } else {
                // Backtrack from target to source
                const path = [];
                let curr = node;
                while (curr !== null) {
                    path.unshift(curr);
                    curr = predecessors[curr];
                }
                paths[node] = path;
                reachableNodes.push(node);
            }
        });

        // Sort reachable nodes deterministically
        reachableNodes.sort((a, b) => {
            if (distances[a] !== distances[b]) return distances[a] - distances[b];
            return a.localeCompare(b);
        });
        unreachableNodes.sort();

        return {
            source: src,
            isValidSource: true,
            distances,
            paths,
            predecessors,
            edgeTaken,
            reachableNodes,
            unreachableNodes,
            reachable: reachableNodes,
            unreachable: unreachableNodes,
            executionMetrics: {
                nodeCount: graph.nodeCount || Object.keys(graph.adj).length,
                edgeCount: graph.edgeCount || 0,
                heapOperations: heapOps,
                relaxationCount: relaxations
            }
        };
    }

    /**
     * Compute shortest path between a specific (source, target) pair
     */
    function getShortestPath(graph, sourceNode, targetNode) {
        if (graph && !graph.adj && graph.nodes) {
            graph = buildAdjacencyList(graph.nodes, graph.edges);
        }

        const src = String(sourceNode || '').trim();
        const tgt = String(targetNode || '').trim();

        if (!graph || !graph.adj) {
            return { found: false, error: 'Invalid graph object.', distance: Infinity, path: [] };
        }
        if (!graph.adj[src]) {
            return { found: false, error: `Source node "${src}" does not exist in graph.`, distance: Infinity, path: [] };
        }
        if (!graph.adj[tgt]) {
            return { found: false, error: `Target node "${tgt}" does not exist in graph.`, distance: Infinity, path: [] };
        }

        // Source and Target are identical
        if (src === tgt) {
            return {
                source: src,
                target: tgt,
                found: true,
                distance: 0,
                path: [src],
                legs: [],
                message: 'Source and target locations are identical (distance: 0 km).'
            };
        }

        const dijkstraResult = dijkstraShortestPath(graph, src);
        const dist = dijkstraResult.distances[tgt];

        if (dist === Infinity || !dijkstraResult.paths[tgt] || dijkstraResult.paths[tgt].length === 0) {
            return {
                source: src,
                target: tgt,
                found: false,
                distance: Infinity,
                path: [],
                legs: [],
                error: `Target node "${tgt}" is unreachable from source "${src}".`
            };
        }

        const pathNodes = dijkstraResult.paths[tgt];
        const legs = [];
        for (let i = 0; i < pathNodes.length - 1; i++) {
            const u = pathNodes[i];
            const v = pathNodes[i + 1];
            const edge = (graph.adj[u] || []).find(e => e.node === v);
            legs.push({
                from: u,
                to: v,
                weight: edge ? edge.weight : 0,
                road: edge ? edge.road : `${u}-${v} Road`
            });
        }

        return {
            source: src,
            target: tgt,
            found: true,
            distance: Number(dist.toFixed(2)),
            path: pathNodes,
            legs,
            predecessors: dijkstraResult.predecessors
        };
    }

    /**
     * Compute an all-pairs distance and path matrix among a subset of nodes (e.g. Depot + customer stops)
     */
    function computeAllPairs(graph, subsetNodes) {
        if (graph && !graph.adj && graph.nodes) {
            graph = buildAdjacencyList(graph.nodes, graph.edges);
        }
        const nodes = Array.from(new Set(subsetNodes.map(s => String(s || '').trim()).filter(Boolean)));
        const distMatrix = {};
        const pathMatrix = {};

        nodes.forEach(src => {
            distMatrix[src] = {};
            pathMatrix[src] = {};
            const dijkstraRes = dijkstraShortestPath(graph, src);

            nodes.forEach(tgt => {
                distMatrix[src][tgt] = dijkstraRes.distances[tgt] !== undefined ? dijkstraRes.distances[tgt] : Infinity;
                pathMatrix[src][tgt] = dijkstraRes.paths[tgt] || [];
            });
        });

        return { nodes, distMatrix, pathMatrix };
    }

    // =========================================================================
    // 5. NEAREST-NEIGHBOR TSP APPROXIMATION HEURISTIC
    // =========================================================================

    /**
     * Approximate Travelling Salesperson Problem (TSP) delivery tour using the
     * Nearest-Neighbor greedy heuristic based on Dijkstra shortest paths.
     *
     * Procedure:
     * 1. Start at depotNode.
     * 2. Iteratively identify the nearest unvisited required delivery location using Dijkstra shortest-path distance.
     * 3. Move to that location, append to tour, and mark as visited.
     * 4. Repeat until all unique delivery locations are visited.
     * 5. Return to depotNode via shortest path.
     *
     * Complexity Analysis:
     * - Let k = number of required delivery locations.
     * - Number of greedy selection steps: k steps.
     * - In each step, we query Dijkstra shortest distances from current node: O((V + E) log V).
     * - Total Time Complexity: O(k · (V + E) log V)
     * - For precomputed all-pairs matrix: O(k · (V + E) log V + k²) = O(k² + (V + E) log V).
     *
     * @param {Object} graph - Graph object
     * @param {string} depotNode - Hub node identifier (default 'Depot')
     * @param {Array<string>} requiredDeliveryLocations - List of destination customer node IDs
     * @returns {Object} Complete delivery tour, leg-by-leg road breakdown, mileage, and proofs
     */
    function nearestNeighborTSP(graph, depotNode = 'Depot', requiredDeliveryLocations = []) {
        if (graph && !graph.adj && graph.nodes) {
            graph = buildAdjacencyList(graph.nodes, graph.edges);
        }

        if (!graph || !graph.adj) {
            return {
                success: false,
                error: 'Invalid graph topology provided.',
                tour: [],
                totalDistanceKm: 0,
                legs: []
            };
        }

        const depot = String(depotNode || 'Depot').trim();
        if (!graph.adj[depot]) {
            return {
                success: false,
                error: `Specified depot hub "${depot}" does not exist in the delivery road network.`,
                tour: [],
                totalDistanceKm: 0,
                legs: []
            };
        }

        // Clean, sanitize, and de-duplicate destination list
        const rawList = Array.isArray(requiredDeliveryLocations) ? requiredDeliveryLocations : [];
        const unknownNodes = [];
        const uniqueDestinations = [];
        const destSet = new Set();

        rawList.forEach(item => {
            const dest = String(item || '').trim();
            if (!dest) return;
            if (!graph.adj[dest]) {
                unknownNodes.push(dest);
                return;
            }
            // If the depot is passed in the delivery list, omit it so it is not visited twice
            if (dest === depot) return;

            if (!destSet.has(dest)) {
                destSet.add(dest);
                uniqueDestinations.push(dest);
            }
        });

        // Error out if invalid delivery locations were supplied
        if (unknownNodes.length > 0) {
            const uniqueUnknown = Array.from(new Set(unknownNodes));
            return {
                success: false,
                error: `Unknown delivery destination(s) not in network: ${uniqueUnknown.join(', ')}`,
                tour: [],
                totalDistanceKm: 0,
                legs: []
            };
        }

        // Empty delivery list: vehicle remains at depot
        if (uniqueDestinations.length === 0) {
            return {
                success: true,
                depot,
                tour: [depot],
                orderedStops: [],
                totalDistance: 0.0,
                totalDistanceKm: 0.0,
                legs: [],
                fullTourPath: [depot],
                stopsCount: 0,
                deliveryStopsCount: 0,
                visitedLocations: [],
                isClosedLoop: true,
                isHeuristic: true,
                message: 'No delivery locations requested. Courier vehicle remains stationary at Depot.'
            };
        }

        // Cache Dijkstra calculations per visited node
        const dijkstraCache = {};
        function getDijkstra(node) {
            if (!dijkstraCache[node]) {
                dijkstraCache[node] = dijkstraShortestPath(graph, node);
            }
            return dijkstraCache[node];
        }

        const unvisited = new Set(uniqueDestinations);
        const tour = [depot];
        const legs = [];
        let currentNode = depot;
        let totalDistance = 0.0;

        // Greedy Nearest-Neighbor Iteration
        while (unvisited.size > 0) {
            const dijkstraFromCurr = getDijkstra(currentNode);
            let nearestNode = null;
            let minDistance = Infinity;

            // Find unvisited candidate with minimum shortest-path distance
            const candidates = Array.from(unvisited).sort(); // Alphabetical sort for deterministic tie-breaker
            for (let i = 0; i < candidates.length; i++) {
                const candidate = candidates[i];
                const d = dijkstraFromCurr.distances[candidate];

                if (d < minDistance) {
                    minDistance = d;
                    nearestNode = candidate;
                } else if (d === minDistance && d !== Infinity) {
                    // Tie-breaker: choose alphabetical order (already ensured by sort)
                    if (!nearestNode || candidate.localeCompare(nearestNode) < 0) {
                        nearestNode = candidate;
                    }
                }
            }

            // Check connectivity: if nearest candidate has distance Infinity, graph is disconnected
            if (minDistance === Infinity || !nearestNode) {
                const stranded = Array.from(unvisited).join(', ');
                return {
                    success: false,
                    error: `Network disconnected: Cannot reach remaining destination(s) [${stranded}] from current stop "${currentNode}".`,
                    tour,
                    totalDistanceKm: Number(totalDistance.toFixed(2)),
                    legs,
                    unreachableLocations: Array.from(unvisited)
                };
            }

            // Construct detailed road leg from currentNode to nearestNode
            const subPath = dijkstraFromCurr.paths[nearestNode] || [currentNode, nearestNode];
            const legRoads = [];
            for (let r = 0; r < subPath.length - 1; r++) {
                const u = subPath[r];
                const v = subPath[r + 1];
                const edge = (graph.adj[u] || []).find(e => e.node === v);
                legRoads.push(edge ? edge.road : `${u}-${v}`);
            }

            legs.push({
                legIndex: legs.length + 1,
                from: currentNode,
                to: nearestNode,
                distance: Number(minDistance.toFixed(2)),
                cumulativeDistance: Number((totalDistance + minDistance).toFixed(2)),
                path: subPath,
                roadNames: legRoads,
                isReturnToDepot: false
            });

            totalDistance += minDistance;
            currentNode = nearestNode;
            tour.push(nearestNode);
            unvisited.delete(nearestNode);
        }

        // Return Leg to Depot
        const returnDijkstra = getDijkstra(currentNode);
        const returnDist = returnDijkstra.distances[depot];

        if (returnDist === Infinity || returnDist === undefined) {
            return {
                success: false,
                error: `Closed-loop failure: Courier cannot return to "${depot}" from final delivery stop "${currentNode}".`,
                tour,
                totalDistance: Number(totalDistance.toFixed(2)),
                totalDistanceKm: Number(totalDistance.toFixed(2)),
                legs,
                isClosedLoop: false
            };
        }

        const returnPath = returnDijkstra.paths[depot] || [currentNode, depot];
        const returnRoads = [];
        for (let r = 0; r < returnPath.length - 1; r++) {
            const u = returnPath[r];
            const v = returnPath[r + 1];
            const edge = (graph.adj[u] || []).find(e => e.node === v);
            returnRoads.push(edge ? edge.road : `${u}-${v}`);
        }

        legs.push({
            legIndex: legs.length + 1,
            from: currentNode,
            to: depot,
            distance: Number(returnDist.toFixed(2)),
            cumulativeDistance: Number((totalDistance + returnDist).toFixed(2)),
            path: returnPath,
            roadNames: returnRoads,
            isReturnToDepot: true
        });

        totalDistance += returnDist;
        tour.push(depot);

        // Build continuous sequence of road nodes traversed
        const fullTourPath = [];
        legs.forEach((leg, idx) => {
            if (idx === 0) {
                fullTourPath.push(...leg.path);
            } else {
                // omit the first node of subsequent legs to avoid duplicate node entries
                fullTourPath.push(...leg.path.slice(1));
            }
        });

        return {
            success: true,
            depot,
            tour,
            orderedStops: tour.slice(1, -1),
            totalDistance: Number(totalDistance.toFixed(2)),
            totalDistanceKm: Number(totalDistance.toFixed(2)),
            legs,
            fullTourPath,
            stopsCount: uniqueDestinations.length,
            deliveryStopsCount: uniqueDestinations.length,
            visitedLocations: uniqueDestinations,
            isClosedLoop: true,
            isHeuristic: true,
            heuristicNotice: 'Nearest Neighbor is a greedy approximation heuristic. It constructs an efficient delivery circuit in O(k · (V+E)log V) time, but does not guarantee the theoretical global minimum TSP tour.',
            complexity: {
                time: `O(k · (V + E) log V) where k = ${uniqueDestinations.length} delivery stops, V = ${graph.nodeCount}, E = ${graph.edgeCount}`,
                space: `O(V + E) for shortest-path predecessor tracking and Adjacency List`
            }
        };
    }

    return {
        DEFAULT_NETWORK,
        MinHeap,
        validateGraph,
        buildAdjacencyList,
        parseGraphCSV,
        dijkstraShortestPath,
        getShortestPath,
        computeAllPairs,
        nearestNeighborTSP,
        phaseStatus: {
            graphModel: 'IMPLEMENTED (Adjacency List G = (V,E,W))',
            dijkstra: 'IMPLEMENTED (Min-Heap O((V+E) log V))',
            nearestNeighborTSP: 'IMPLEMENTED (Greedy Approximation Heuristic)'
        }
    };
}));
