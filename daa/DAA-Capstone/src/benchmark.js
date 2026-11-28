/**
 * MINI COURIER PLANNER — In-Browser Performance Benchmark Engine
 * Design & Analysis of Algorithms Capstone Project
 *
 * Runs high-resolution empirical runtime profiling using performance.now()
 * directly in the browser or Node.js environment.
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define(['./sorting', './knapsack', './graph', './pipeline'], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory(
            require('./sorting'),
            require('./knapsack'),
            require('./graph'),
            require('./pipeline')
        );
    } else {
        root.CourierBenchmark = factory(
            root.CourierSorting,
            root.CourierKnapsack,
            root.CourierGraph,
            root.CourierPipeline
        );
    }
}(typeof self !== 'undefined' ? self : this, function (CourierSorting, CourierKnapsack, CourierGraph, CourierPipeline) {

    const RANDOM_SEED = 42;

    function pseudoRandom(seed) {
        let s = seed % 2147483647;
        if (s <= 0) s += 2147483646;
        return function () {
            s = (s * 16807) % 2147483647;
            return (s - 1) / 2147483646;
        };
    }

    function generateParcels(n, seed = RANDOM_SEED) {
        const rand = pseudoRandom(seed + n);
        const nodePool = ['C1', 'C2', 'C3', 'C4', 'C5'];
        const priorities = ['High', 'Medium', 'Low'];
        const parcels = [];

        for (let i = 1; i <= n; i++) {
            const h = Math.floor(rand() * 10) + 9;
            const mList = ['00', '15', '30', '45'];
            const m = mList[Math.floor(rand() * mList.length)];
            parcels.push({
                parcel_id: `P${String(i).padStart(4, '0')}`,
                weight: Math.round((rand() * 7.0 + 1.0) * 10) / 10,
                value: Math.floor(rand() * 1850) + 150,
                deadline: `${String(h).padStart(2, '0')}:${m}`,
                priority: priorities[Math.floor(rand() * priorities.length)],
                delivery_location: nodePool[Math.floor(rand() * nodePool.length)]
            });
        }
        return parcels;
    }

    function generateGraph(numVertices, seed = RANDOM_SEED) {
        const rand = pseudoRandom(seed + numVertices);
        const nodes = [];
        for (let i = 0; i < numVertices; i++) {
            nodes.push({
                id: `N${i}`,
                name: `Node N${i}`,
                type: i === 0 ? 'depot' : 'customer',
                x: 200,
                y: 100
            });
        }

        const edges = [];
        const seen = new Set();
        function addEdge(u, v, w) {
            const k = u < v ? `${u}--${v}` : `${v}--${u}`;
            if (!seen.has(k) && u !== v) {
                seen.add(k);
                edges.push({
                    source: u,
                    target: v,
                    weight: Math.round(w * 10) / 10,
                    road: `Road ${u}-${v}`
                });
            }
        }

        // Spanning tree
        const nodeIds = nodes.map(n => n.id);
        const connected = [nodeIds[0]];
        const unconnected = nodeIds.slice(1);

        while (unconnected.length > 0) {
            const u = connected[Math.floor(rand() * connected.length)];
            const v = unconnected.shift();
            addEdge(u, v, rand() * 8.0 + 1.5);
            connected.push(v);
        }

        // Extra edges
        const desiredExtra = Math.floor(numVertices * 1.5);
        let attempts = 0;
        while (edges.length < (numVertices - 1 + desiredExtra) && attempts < numVertices * 10) {
            attempts++;
            const uIdx = Math.floor(rand() * nodeIds.length);
            let vIdx = Math.floor(rand() * nodeIds.length);
            if (uIdx !== vIdx) {
                addEdge(nodeIds[uIdx], nodeIds[vIdx], rand() * 8.0 + 2.0);
            }
        }

        return { nodes, edges };
    }

    function measure(fn, reps = 5) {
        // Warmup
        fn();

        const times = [];
        for (let i = 0; i < reps; i++) {
            const t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            fn();
            const t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            times.push(t1 - t0);
        }
        times.sort((a, b) => a - b);
        const mid = Math.floor(times.length / 2);
        const median = times.length % 2 === 0 ? (times[mid - 1] + times[mid]) / 2 : times[mid];
        const mean = times.reduce((s, v) => s + v, 0) / times.length;
        return {
            medianMs: Math.max(0.001, Math.round(median * 1000) / 1000),
            meanMs: Math.max(0.001, Math.round(mean * 1000) / 1000),
            minMs: Math.max(0.001, Math.round(times[0] * 1000) / 1000),
            maxMs: Math.max(0.001, Math.round(times[times.length - 1] * 1000) / 1000)
        };
    }

    function runFullSuite(reps = 5, onProgress = null) {
        const results = [];
        const totalSteps = 4; // 4 core algorithms

        // 1. Sorting
        if (onProgress) onProgress('Benchmarking Merge Sort (O(n log n))...', 25);
        const sortSizes = [10, 20, 50, 100, 200, 500, 1000];
        sortSizes.forEach(n => {
            const data = generateParcels(n);
            const stats = measure(() => CourierSorting.mergeSortParcels(data, 'courier_priority'), reps);
            results.push({
                algorithm: 'Merge Sort',
                category: 'Sorting',
                input_size: n,
                parameters: `items=${n}, criteria=courier_priority`,
                median_time_ms: stats.medianMs,
                mean_time_ms: stats.meanMs,
                min_time_ms: stats.minMs,
                max_time_ms: stats.maxMs,
                repetitions: reps,
                theoretical_complexity: 'O(n log n)',
                unit: 'ms'
            });
        });

        // 2. Knapsack
        if (onProgress) onProgress('Benchmarking 0/1 Knapsack DP (O(n · W))...', 50);
        const knapConfigs = [[15, 15], [30, 25], [50, 50], [100, 75], [200, 100], [300, 150]];
        knapConfigs.forEach(([n, w]) => {
            const data = generateParcels(n);
            const stats = measure(() => CourierKnapsack.knapsack01DP(data, w), reps);
            results.push({
                algorithm: '0/1 Knapsack DP',
                category: 'Optimization',
                input_size: n,
                parameters: `W=${w}kg, cells=${n * w}`,
                median_time_ms: stats.medianMs,
                mean_time_ms: stats.meanMs,
                min_time_ms: stats.minMs,
                max_time_ms: stats.maxMs,
                repetitions: reps,
                theoretical_complexity: 'O(n · W)',
                unit: 'ms'
            });
        });

        // 3. Dijkstra
        if (onProgress) onProgress('Benchmarking Dijkstra Min-Heap (O((V + E) log V))...', 75);
        const graphSizes = [6, 15, 30, 60, 120, 250];
        graphSizes.forEach(vCount => {
            let g, src;
            if (vCount === 6) {
                g = CourierGraph.DEFAULT_NETWORK;
                src = 'Depot';
            } else {
                g = generateGraph(vCount);
                src = g.nodes[0].id;
            }
            const eCount = g.edges.length;
            const stats = measure(() => CourierGraph.dijkstraShortestPath(g, src), reps);
            results.push({
                algorithm: 'Dijkstra Shortest Path',
                category: 'Graph',
                input_size: vCount,
                parameters: `|V|=${vCount}, |E|=${eCount}`,
                median_time_ms: stats.medianMs,
                mean_time_ms: stats.meanMs,
                min_time_ms: stats.minMs,
                max_time_ms: stats.maxMs,
                repetitions: reps,
                theoretical_complexity: 'O((V + E) log V)',
                unit: 'ms'
            });
        });

        // 4. TSP
        if (onProgress) onProgress('Benchmarking Nearest-Neighbor TSP (O(K · (V+E)log V + K²))...', 100);
        const tspConfigs = [3, 5, 8, 12, 16, 24];
        tspConfigs.forEach(kStops => {
            const g = generateGraph(Math.max(30, kStops + 5));
            const depot = g.nodes[0].id;
            const stops = g.nodes.slice(1, kStops + 1).map(n => n.id);
            const stats = measure(() => CourierGraph.nearestNeighborTSP(g, depot, stops), reps);
            results.push({
                algorithm: 'Nearest-Neighbor TSP',
                category: 'Routing',
                input_size: kStops,
                parameters: `stops=${kStops}, |V|=${g.nodes.length}`,
                median_time_ms: stats.medianMs,
                mean_time_ms: stats.meanMs,
                min_time_ms: stats.minMs,
                max_time_ms: stats.maxMs,
                repetitions: reps,
                theoretical_complexity: 'O(K · (V + E) log V + K²)',
                unit: 'ms'
            });
        });

        return results;
    }

    return {
        runFullSuite,
        generateParcels,
        generateGraph,
        measure
    };
}));
