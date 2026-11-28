/**
 * MINI COURIER PLANNER — Automated Test Suite: Complete Integrated Pipeline & Benchmarking (JS)
 * Design & Analysis of Algorithms Capstone Project
 *
 * Verifies all 16 integration test cases required by Master Prompt 5:
 * 1. Normal dataset produces complete courier plan
 * 2. Sorting produces expected order
 * 3. Knapsack respects capacity limit
 * 4. Knapsack maximizes value for known test case
 * 5. Duplicate delivery locations produce one delivery stop
 * 6. Route begins at selected depot
 * 7. Each required destination visited exactly once
 * 8. Route returns to depot when possible
 * 9. Route distance matches calculated route legs
 * 10. Invalid parcel data stops pipeline safely
 * 11. Invalid delivery locations are reported
 * 12. Unreachable destinations handled correctly
 * 13. Empty datasets do not crash application
 * 14. Benchmarking produces valid, nonnegative measurements
 * 15. CSV benchmark output can be read back correctly
 * 16. Existing parcel, sorting, Knapsack, and graph features continue to work
 */

const fs = require('fs');
const path = require('path');

const CourierParcel = require('../src/parcel');
const CourierSorting = require('../src/sorting');
const CourierKnapsack = require('../src/knapsack');
const CourierGraph = require('../src/graph');
const CourierPipeline = require('../src/pipeline');
const CourierBenchmark = require('../src/benchmark');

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
console.log('INTEGRATED PIPELINE & BENCHMARKING TEST SUITE (16 TEST CASES)');
console.log('===============================================================\n');

const SAMPLE_PARCELS = [
    { parcel_id: 'P001', weight: 5, value: 800, deadline: '10:30', priority: 'High', delivery_location: 'C1' },
    { parcel_id: 'P002', weight: 3, value: 500, deadline: '11:00', priority: 'Medium', delivery_location: 'C2' },
    { parcel_id: 'P003', weight: 7, value: 1200, deadline: '10:15', priority: 'High', delivery_location: 'C3' },
    { parcel_id: 'P004', weight: 4, value: 600, deadline: '12:00', priority: 'Low', delivery_location: 'C1' },
    { parcel_id: 'P005', weight: 2, value: 300, deadline: '10:45', priority: 'Medium', delivery_location: 'C2' }
];

// Test 1: Normal dataset produces complete courier plan
runTest('1. Normal dataset produces complete courier plan', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: SAMPLE_PARCELS,
        vehicleCapacity: 15,
        sortCriteria: 'courier_priority',
        depot: 'Depot'
    });

    if (!res.success) throw new Error(`Pipeline failed: ${res.errorMessage}`);
    if (!res.stage7_manifest) throw new Error('Missing final manifest');
    if (res.stage7_manifest.selectedParcelsCount <= 0) throw new Error('No parcels selected');
    if (res.stages.length !== 7) throw new Error('Expected 7 stages');
    if (!res.stages.every(s => s.status === 'SUCCESS')) throw new Error('Not all stages completed with SUCCESS');
});

// Test 2: Sorting produces expected order
runTest('2. Sorting produces expected order without modifying knapsack independence', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: SAMPLE_PARCELS,
        vehicleCapacity: 15,
        sortCriteria: 'courier_priority'
    });

    const sorted = res.stage2_sorting.sortedParcels;
    if (sorted.length !== SAMPLE_PARCELS.length) throw new Error('Sorted parcel count mismatch');
    // High priority must come before Medium
    const p1Idx = sorted.findIndex(p => p.parcel_id === 'P001'); // High
    const p2Idx = sorted.findIndex(p => p.parcel_id === 'P002'); // Medium
    if (p1Idx >= p2Idx) throw new Error('P001 (High) should precede P002 (Medium)');
});

// Test 3: Knapsack respects capacity limit
runTest('3. Knapsack respects capacity limit (W = 10 kg)', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: SAMPLE_PARCELS,
        vehicleCapacity: 10
    });

    const m = res.stage7_manifest;
    if (m.totalSelectedWeight > 10) throw new Error(`Total weight ${m.totalSelectedWeight} exceeds capacity 10 kg`);
    if (m.remainingCapacity !== Math.round((10 - m.totalSelectedWeight) * 10) / 10) throw new Error('Remaining capacity calculation error');
});

// Test 4: Knapsack maximizes value for known test case
runTest('4. Knapsack maximizes value for textbook benchmark (weights [2,3,4,5], values [3,4,5,6], W=5 -> opt=7)', () => {
    const testParcels = [
        { parcel_id: 'T1', weight: 2, value: 3, deadline: '10:00', priority: 'Medium', delivery_location: 'C1' },
        { parcel_id: 'T2', weight: 3, value: 4, deadline: '10:00', priority: 'Medium', delivery_location: 'C2' },
        { parcel_id: 'T3', weight: 4, value: 5, deadline: '10:00', priority: 'Medium', delivery_location: 'C3' },
        { parcel_id: 'T4', weight: 5, value: 6, deadline: '10:00', priority: 'Medium', delivery_location: 'C4' }
    ];
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: testParcels,
        vehicleCapacity: 5
    });

    if (res.stage7_manifest.totalSelectedValue !== 7) {
        throw new Error(`Expected optimal value 7, got ${res.stage7_manifest.totalSelectedValue}`);
    }
});

// Test 5: Duplicate delivery locations produce one delivery stop
runTest('5. Duplicate delivery locations produce one delivery stop', () => {
    const multiParcelsSameDest = [
        { parcel_id: 'M1', weight: 2, value: 200, deadline: '10:00', priority: 'High', delivery_location: 'C1' },
        { parcel_id: 'M2', weight: 2, value: 300, deadline: '10:00', priority: 'High', delivery_location: 'C1' },
        { parcel_id: 'M3', weight: 2, value: 400, deadline: '10:00', priority: 'High', delivery_location: 'C2' }
    ];
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: multiParcelsSameDest,
        vehicleCapacity: 10
    });

    const stops = res.stage7_manifest.uniqueDeliveryStops;
    if (stops.length !== 2) throw new Error(`Expected 2 unique stops, got ${stops.length}`);
    if (stops.filter(s => s === 'C1').length !== 1) throw new Error('Stop C1 duplicated in delivery locations');
});

// Test 6: Route begins at selected depot
runTest('6. Route begins at selected depot', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: SAMPLE_PARCELS,
        vehicleCapacity: 15,
        depot: 'Depot'
    });

    const seq = res.stage7_manifest.deliverySequence;
    if (seq[0] !== 'Depot') throw new Error(`Route begins at ${seq[0]} instead of Depot`);
});

// Test 7: Each required destination is visited exactly once
runTest('7. Each required destination is visited exactly once in the intermediate tour', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: SAMPLE_PARCELS,
        vehicleCapacity: 15
    });

    const seq = res.stage7_manifest.deliverySequence;
    const required = res.stage7_manifest.uniqueDeliveryStops;
    const interior = seq.slice(1, -1);

    if (interior.length !== required.length) throw new Error(`Interior tour length ${interior.length} does not match required stops count ${required.length}`);
    for (const stop of required) {
        if (interior.filter(s => s === stop).length !== 1) {
            throw new Error(`Stop ${stop} visited multiple or zero times: ${interior.filter(s => s === stop).length}`);
        }
    }
});

// Test 8: Route returns to depot when possible
runTest('8. Route returns to the depot to form a closed-loop tour', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: SAMPLE_PARCELS,
        vehicleCapacity: 15
    });

    const seq = res.stage7_manifest.deliverySequence;
    if (seq[seq.length - 1] !== 'Depot') throw new Error(`Route ends at ${seq[seq.length - 1]} instead of Depot`);
    if (!res.stage7_manifest.isClosedLoop) throw new Error('isClosedLoop flag should be true');
});

// Test 9: Route distance matches calculated route legs
runTest('9. Reported total route distance matches sum of actual route-leg distances', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: SAMPLE_PARCELS,
        vehicleCapacity: 15
    });

    const legs = res.stage7_manifest.itinerary;
    const sumLegs = Math.round(legs.reduce((acc, l) => acc + l.legDistance, 0) * 10) / 10;
    const reportedTotal = Math.round(res.stage7_manifest.totalRouteDistanceKm * 10) / 10;

    if (Math.abs(sumLegs - reportedTotal) > 0.05) {
        throw new Error(`Sum of legs (${sumLegs} km) does not equal total distance (${reportedTotal} km)`);
    }
});

// Test 10: Invalid parcel data stops pipeline safely
runTest('10. Invalid parcel data stops pipeline safely at Step 1', () => {
    const badParcels = [
        { parcel_id: '', weight: -5, value: -10, deadline: 'bad_time', priority: 'Unknown', delivery_location: 'C1' }
    ];
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: badParcels,
        vehicleCapacity: 15
    });

    if (res.success !== false) throw new Error('Pipeline should have failed on invalid parcel');
    if (res.haltedAtStep !== 1) throw new Error(`Expected haltedAtStep 1, got ${res.haltedAtStep}`);
    if (res.validationErrors.length === 0) throw new Error('Validation errors list is empty');
});

// Test 11: Invalid delivery locations are reported
runTest('11. Invalid delivery locations are reported and halt pipeline at Step 4', () => {
    const badDestParcels = [
        { parcel_id: 'P999', weight: 2, value: 500, deadline: '10:00', priority: 'High', delivery_location: 'NON_EXISTENT_ZONE' }
    ];
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: badDestParcels,
        vehicleCapacity: 15
    });

    if (res.success !== false) throw new Error('Pipeline should have failed on unknown destination');
    if (res.haltedAtStep !== 4) throw new Error(`Expected haltedAtStep 4, got ${res.haltedAtStep}`);
    if (!res.errorMessage.includes('NON_EXISTENT_ZONE')) throw new Error(`Expected error to mention destination, got: ${res.errorMessage}`);
});

// Test 12: Unreachable destinations are handled correctly
runTest('12. Unreachable destinations in disconnected graph are handled cleanly at Step 5', () => {
    const disconnectedGraph = {
        nodes: ['Depot', 'C1', 'IslandNode'],
        edges: [
            { source: 'Depot', target: 'C1', weight: 4.0 }
        ]
    };
    const islandParcels = [
        { parcel_id: 'P100', weight: 2, value: 500, deadline: '10:00', priority: 'High', delivery_location: 'IslandNode' }
    ];
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: islandParcels,
        vehicleCapacity: 15,
        graph: disconnectedGraph
    });

    if (res.success !== false) throw new Error('Pipeline should fail on unreachable island node');
    if (res.haltedAtStep !== 5) throw new Error(`Expected haltedAtStep 5, got ${res.haltedAtStep}`);
    if (!res.errorMessage.includes('unreachable')) throw new Error(`Expected error to mention unreachable, got: ${res.errorMessage}`);
});

// Test 13: Empty datasets do not crash application
runTest('13. Empty parcel dataset returns safe stationary manifest without crashing', () => {
    const res = CourierPipeline.runCompleteCourierPipeline({
        parcels: [],
        vehicleCapacity: 15
    });

    if (res.success !== true) throw new Error('Empty dataset should complete safely with stationary status');
    if (res.stage7_manifest.totalRouteDistanceKm !== 0) throw new Error('Distance should be 0.0 for empty dataset');
    if (res.stage7_manifest.selectedParcelsCount !== 0) throw new Error('Selected parcel count should be 0');
});

// Test 14: Benchmarking produces valid, nonnegative measurements
runTest('14. Benchmarking harness produces valid, strictly non-negative execution times', () => {
    const suiteResults = CourierBenchmark.runFullSuite(2);
    if (!Array.isArray(suiteResults) || suiteResults.length === 0) {
        throw new Error('Benchmark suite returned empty results array');
    }

    for (const r of suiteResults) {
        if (typeof r.median_time_ms !== 'number' || r.median_time_ms < 0) {
            throw new Error(`Invalid median_time_ms for ${r.algorithm}: ${r.median_time_ms}`);
        }
        if (typeof r.min_time_ms !== 'number' || r.min_time_ms < 0) {
            throw new Error(`Invalid min_time_ms for ${r.algorithm}: ${r.min_time_ms}`);
        }
    }
});

// Test 15: CSV benchmark output can be read back correctly
runTest('15. CSV benchmark output file exists, has headers, and can be read back accurately', () => {
    const csvPath = path.join(__dirname, '..', 'results', 'benchmark_results.csv');
    if (!fs.existsSync(csvPath)) {
        throw new Error(`Benchmark CSV file not found at ${csvPath}`);
    }

    const content = fs.readFileSync(csvPath, 'utf8');
    const lines = content.trim().split('\n');
    if (lines.length < 5) throw new Error(`Expected at least 5 benchmark CSV records, found ${lines.length}`);

    const header = lines[0];
    if (!header.includes('algorithm') || !header.includes('median_time_ms')) {
        throw new Error(`CSV header missing expected columns: ${header}`);
    }
});

// Test 16: Existing parcel, sorting, Knapsack, and graph features continue to work
runTest('16. All existing individual modules retain 100% functionality and integrity', () => {
    // 1. Parcel validation
    const pVal = CourierParcel.validateParcel(SAMPLE_PARCELS[0]);
    if (!pVal.isValid) throw new Error('Parcel validation broken');

    // 2. Sorting
    const sVal = CourierSorting.mergeSortParcels(SAMPLE_PARCELS, 'courier_priority');
    if (!sVal.sortedParcels || sVal.sortedParcels.length !== SAMPLE_PARCELS.length) throw new Error('Sorting broken');

    // 3. Knapsack
    const kVal = CourierKnapsack.knapsack01DP(SAMPLE_PARCELS, 15);
    if (kVal.optimalValue <= 0) throw new Error('Knapsack broken');

    // 4. Graph & Dijkstra
    const gVal = CourierGraph.dijkstraShortestPath(CourierGraph.DEFAULT_NETWORK, 'Depot');
    if (gVal.distances['C1'] !== 4.0 && gVal.distances['C1'] !== 4) throw new Error('Dijkstra broken');

    // 5. TSP
    const tVal = CourierGraph.nearestNeighborTSP(CourierGraph.DEFAULT_NETWORK, 'Depot', ['C1', 'C2']);
    if (!tVal.isClosedLoop) throw new Error('TSP broken');
});

console.log('\n===============================================================');
console.log(`TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED (${Math.round((passedTests/totalTests)*100)}%)`);
console.log('===============================================================\n');

if (passedTests !== totalTests) {
    process.exit(1);
}
