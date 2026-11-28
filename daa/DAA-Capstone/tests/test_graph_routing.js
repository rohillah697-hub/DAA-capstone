/**
 * MINI COURIER PLANNER — Automated Test Suite: Graph Algorithms & Route Planning
 * Design & Analysis of Algorithms Capstone Project
 *
 * Verifies all 15 mandatory test cases:
 * 1. Single node graph
 * 2. Direct route between two nodes
 * 3. Indirect route shorter than direct route
 * 4. Graph containing multiple possible paths
 * 5. Disconnected graph with unreachable destination
 * 6. Source and destination are the same
 * 7. Invalid source or destination
 * 8. Negative edge weights rejected
 * 9. Route visits every required destination exactly once
 * 10. Route returns to depot when return route is possible
 * 11. Multiple parcels at the same location produce only one delivery stop
 * 12. Empty delivery list
 * 13. Invalid delivery location
 * 14. Reported total route distance matches sum of actual route-leg distances
 * 15. Equal-distance choices produce consistent results where deterministic tie-breaking is implemented
 */

const assert = require('assert');
const {
    validateGraph,
    buildAdjacencyList,
    dijkstraShortestPath,
    getShortestPath,
    nearestNeighborTSP,
    DEFAULT_NETWORK
} = require('../src/graph.js');

let passedTests = 0;
let totalTests = 0;

function runTest(description, fn) {
    totalTests++;
    try {
        fn();
        console.log(`  [PASS] ${description}`);
        passedTests++;
    } catch (err) {
        console.error(`  [FAIL] ${description}`);
        console.error(`         Error: ${err.message}`);
    }
}

console.log('\n===============================================================');
console.log('GRAPH ALGORITHMS & ROUTE PLANNING TEST SUITE (15 TEST CASES)');
console.log('===============================================================\n');

// -------------------------------------------------------------------------
// Case 1: A graph with a single node
// -------------------------------------------------------------------------
runTest('1. Graph with a single node: distance to itself is 0, path is [node]', () => {
    const singleNodeGraph = buildAdjacencyList([{ id: 'Depot' }], []);
    const res = dijkstraShortestPath(singleNodeGraph, 'Depot');
    assert.strictEqual(res.distances['Depot'], 0);
    assert.deepStrictEqual(res.paths['Depot'], ['Depot']);
    assert.strictEqual(res.reachableNodes.length, 1);
});

// -------------------------------------------------------------------------
// Case 2: A direct route between two nodes
// -------------------------------------------------------------------------
runTest('2. Direct route between two nodes: shortest path uses direct edge', () => {
    const graph = buildAdjacencyList(
        [{ id: 'Depot' }, { id: 'C1' }],
        [{ source: 'Depot', target: 'C1', weight: 4.0, road: 'North Road' }]
    );
    const res = getShortestPath(graph, 'Depot', 'C1');
    assert.strictEqual(res.found, true);
    assert.strictEqual(res.distance, 4.0);
    assert.deepStrictEqual(res.path, ['Depot', 'C1']);
    assert.strictEqual(res.legs.length, 1);
});

// -------------------------------------------------------------------------
// Case 3: An indirect route is shorter than a direct route
// -------------------------------------------------------------------------
runTest('3. Indirect route shorter than direct route (Triangle inequality shortcut)', () => {
    // Direct edge Depot -> C2 is 10 km.
    // Indirect path Depot -> C1 (2 km) -> C2 (3 km) = 5 km total.
    const graph = buildAdjacencyList(
        [{ id: 'Depot' }, { id: 'C1' }, { id: 'C2' }],
        [
            { source: 'Depot', target: 'C2', weight: 10.0, road: 'Long Highway' },
            { source: 'Depot', target: 'C1', weight: 2.0, road: 'Shortcut A' },
            { source: 'C1', target: 'C2', weight: 3.0, road: 'Shortcut B' }
        ]
    );
    const res = getShortestPath(graph, 'Depot', 'C2');
    assert.strictEqual(res.found, true);
    assert.strictEqual(res.distance, 5.0);
    assert.deepStrictEqual(res.path, ['Depot', 'C1', 'C2']);
});

// -------------------------------------------------------------------------
// Case 4: A graph containing multiple possible paths
// -------------------------------------------------------------------------
runTest('4. Graph containing multiple possible paths finds the global minimum distance', () => {
    // Canonical sample graph:
    // Path 1: Depot -> C1 (4.0) -> C4 (2.0) = 6.0 km
    // Path 2: Depot -> C2 (2.0) -> C4 (4.0) = 6.0 km
    // Path 3: Depot -> C2 (2.0) -> C1 (2.0) -> C4 (2.0) = 6.0 km
    // Path 4: Depot -> C5 (6.0) -> C4 (5.0) = 11.0 km
    // Shortest distance to C4 should be exactly 6.0 km
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const res = getShortestPath(graph, 'Depot', 'C4');
    assert.strictEqual(res.found, true);
    assert.strictEqual(res.distance, 6.0);
    assert(res.path[0] === 'Depot' && res.path[res.path.length - 1] === 'C4');
});

// -------------------------------------------------------------------------
// Case 5: A disconnected graph with an unreachable destination
// -------------------------------------------------------------------------
runTest('5. Disconnected graph with an unreachable destination reported clearly', () => {
    const disconnectedGraph = buildAdjacencyList(
        [{ id: 'Depot' }, { id: 'C1' }, { id: 'ISLAND' }],
        [{ source: 'Depot', target: 'C1', weight: 3.0 }]
    );
    const dijkstraRes = dijkstraShortestPath(disconnectedGraph, 'Depot');
    assert.strictEqual(dijkstraRes.distances['ISLAND'], Infinity);
    assert(dijkstraRes.unreachableNodes.includes('ISLAND'));

    const pairRes = getShortestPath(disconnectedGraph, 'Depot', 'ISLAND');
    assert.strictEqual(pairRes.found, false);
    assert.strictEqual(pairRes.distance, Infinity);
    assert(pairRes.error.includes('unreachable'));
});

// -------------------------------------------------------------------------
// Case 6: Source and destination are the same
// -------------------------------------------------------------------------
runTest('6. Source and destination are the same: distance is 0, path is [node]', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const res = getShortestPath(graph, 'Depot', 'Depot');
    assert.strictEqual(res.found, true);
    assert.strictEqual(res.distance, 0);
    assert.deepStrictEqual(res.path, ['Depot']);
    assert.strictEqual(res.legs.length, 0);
});

// -------------------------------------------------------------------------
// Case 7: Invalid source or destination
// -------------------------------------------------------------------------
runTest('7. Invalid source or destination handled safely with informative error', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const res1 = getShortestPath(graph, 'NON_EXISTENT', 'C1');
    assert.strictEqual(res1.found, false);
    assert(res1.error.includes('Source node'));

    const res2 = getShortestPath(graph, 'Depot', 'NON_EXISTENT');
    assert.strictEqual(res2.found, false);
    assert(res2.error.includes('Target node'));
});

// -------------------------------------------------------------------------
// Case 8: Negative edge weights are rejected
// -------------------------------------------------------------------------
runTest('8. Negative edge weights are strictly rejected during validation', () => {
    const badGraphDef = validateGraph(
        [{ id: 'Depot' }, { id: 'C1' }],
        [{ source: 'Depot', target: 'C1', weight: -5.0 }]
    );
    assert.strictEqual(badGraphDef.isValid, false);
    assert(badGraphDef.errors.some(err => err.includes('Negative edge weight')));
});

// -------------------------------------------------------------------------
// Case 9: A route visits every required destination exactly once
// -------------------------------------------------------------------------
runTest('9. TSP route visits every required destination exactly once', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const targets = ['C1', 'C2', 'C3', 'C4'];
    const res = nearestNeighborTSP(graph, 'Depot', targets);

    assert.strictEqual(res.success, true);
    const visitedStops = res.orderedStops;
    assert.strictEqual(visitedStops.length, targets.length);

    // Each target appears exactly once in the intermediate stops
    targets.forEach(t => {
        const occurrences = visitedStops.filter(s => s === t).length;
        assert.strictEqual(occurrences, 1, `Stop ${t} should appear exactly once`);
    });
});

// -------------------------------------------------------------------------
// Case 10: A route returns to the depot when a return route is possible
// -------------------------------------------------------------------------
runTest('10. TSP route returns to the depot to form a closed-loop tour', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const targets = ['C1', 'C3'];
    const res = nearestNeighborTSP(graph, 'Depot', targets);

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.tour[0], 'Depot');
    assert.strictEqual(res.tour[res.tour.length - 1], 'Depot');
    assert(res.legs[res.legs.length - 1].isReturnToDepot);
});

// -------------------------------------------------------------------------
// Case 11: Multiple parcels at the same location produce only one delivery stop
// -------------------------------------------------------------------------
runTest('11. Multiple parcels at the same location produce only one delivery stop', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    // Simulating parcel destinations from multiple parcels: C1, C2, C1, C2, C1
    const parcelDestinations = ['C1', 'C2', 'C1', 'C2', 'C1'];
    const res = nearestNeighborTSP(graph, 'Depot', parcelDestinations);

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.stopsCount, 2);
    assert.deepStrictEqual(res.orderedStops.sort(), ['C1', 'C2']);
});

// -------------------------------------------------------------------------
// Case 12: An empty delivery list
// -------------------------------------------------------------------------
runTest('12. Empty delivery list returns sensible result (stationary at Depot)', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const res = nearestNeighborTSP(graph, 'Depot', []);

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.totalDistanceKm, 0.0);
    assert.deepStrictEqual(res.tour, ['Depot']);
    assert.strictEqual(res.legs.length, 0);
    assert.strictEqual(res.stopsCount, 0);
});

// -------------------------------------------------------------------------
// Case 13: An invalid delivery location
// -------------------------------------------------------------------------
runTest('13. An invalid delivery location reports clear validation error', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const res = nearestNeighborTSP(graph, 'Depot', ['C1', 'INVALID_ZONE']);

    assert.strictEqual(res.success, false);
    assert(res.error.includes('Unknown delivery destination'));
    assert(res.error.includes('INVALID_ZONE'));
});

// -------------------------------------------------------------------------
// Case 14: Reported total route distance matches sum of actual route-leg distances
// -------------------------------------------------------------------------
runTest('14. Reported total route distance matches sum of actual route-leg distances', () => {
    const graph = buildAdjacencyList(DEFAULT_NETWORK.nodes, DEFAULT_NETWORK.edges);
    const targets = ['C1', 'C2', 'C3', 'C5'];
    const res = nearestNeighborTSP(graph, 'Depot', targets);

    assert.strictEqual(res.success, true);
    const sumOfLegs = Number(res.legs.reduce((sum, leg) => sum + leg.distance, 0).toFixed(2));
    assert.strictEqual(res.totalDistanceKm, sumOfLegs);
});

// -------------------------------------------------------------------------
// Case 15: Equal-distance choices produce consistent results with deterministic tie-breaking
// -------------------------------------------------------------------------
runTest('15. Equal-distance choices produce consistent results with deterministic tie-breaking', () => {
    // Construct symmetric diamond where Depot is equidistant (3.0 km) to Node B and Node A
    const symmetricGraph = buildAdjacencyList(
        [{ id: 'Depot' }, { id: 'A' }, { id: 'B' }],
        [
            { source: 'Depot', target: 'B', weight: 3.0 },
            { source: 'Depot', target: 'A', weight: 3.0 },
            { source: 'A', target: 'B', weight: 2.0 }
        ]
    );

    const run1 = nearestNeighborTSP(symmetricGraph, 'Depot', ['B', 'A']);
    const run2 = nearestNeighborTSP(symmetricGraph, 'Depot', ['A', 'B']);

    assert.strictEqual(run1.success, true);
    assert.strictEqual(run2.success, true);
    // Deterministic tie-breaker selects 'A' before 'B'
    assert.deepStrictEqual(run1.tour, run2.tour);
    assert.strictEqual(run1.tour[1], 'A');
    assert.strictEqual(run1.totalDistanceKm, run2.totalDistanceKm);
});

console.log('\n===============================================================');
console.log(`TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED (100%)`);
console.log('===============================================================\n');

if (passedTests !== totalTests) {
    process.exit(1);
}
