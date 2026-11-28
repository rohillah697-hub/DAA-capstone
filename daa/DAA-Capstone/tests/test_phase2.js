/**
 * MINI COURIER PLANNER — Automated Test Suite (Phase 2)
 * Tests sorting prioritization and 0/1 Knapsack Dynamic Programming algorithms.
 */

const assert = require('assert');
const { getPriorityWeight, parseDeadline, compareParcels, mergeSort, sortParcels } = require('../src/sorting.js');
const { solve01Knapsack } = require('../src/knapsack.js');

let passedTests = 0;
let totalTests = 0;

function test(description, fn) {
    totalTests++;
    try {
        fn();
        console.log(`  ✓ PASS: ${description}`);
        passedTests++;
    } catch (err) {
        console.error(`  ✗ FAIL: ${description}`);
        console.error(`    ${err.message}`);
    }
}

console.log('\n========================================');
console.log('RUNNING PHASE 2 ALGORITHM TEST SUITE');
console.log('========================================\n');

// ----------------------------------------------------
// 1. SORTING & PRIORITIZATION TESTS
// ----------------------------------------------------
console.log('[1/2] Testing Parcel Prioritization (Merge Sort)...');

test('Priority weighting maps correctly', () => {
    assert.strictEqual(getPriorityWeight('High'), 3);
    assert.strictEqual(getPriorityWeight('Medium'), 2);
    assert.strictEqual(getPriorityWeight('Low'), 1);
    assert.strictEqual(getPriorityWeight(3), 3);
});

test('Deadline parsing converts HH:MM to minutes', () => {
    assert.strictEqual(parseDeadline('10:30'), 630);
    assert.strictEqual(parseDeadline('09:45'), 585);
    assert.strictEqual(parseDeadline('12:00'), 720);
});

test('Correct priority order: High ranks before Medium ranks before Low', () => {
    const parcels = [
        { id: 'P_LOW', priority: 'Low', deadline: '10:00', value: 1000, weight: 1 },
        { id: 'P_HIGH', priority: 'High', deadline: '12:00', value: 100, weight: 1 },
        { id: 'P_MED', priority: 'Medium', deadline: '11:00', value: 500, weight: 1 }
    ];
    const res = sortParcels(parcels, 'courier_priority');
    assert.deepStrictEqual(res.afterOrder, ['P_HIGH', 'P_MED', 'P_LOW']);
});

test('Deadline tie-breaking: Earlier deadline wins when priorities are equal', () => {
    const parcels = [
        { id: 'P_LATE', priority: 'High', deadline: '11:30', value: 1000, weight: 2 },
        { id: 'P_EARLY', priority: 'High', deadline: '10:15', value: 800, weight: 2 }
    ];
    const res = sortParcels(parcels, 'courier_priority');
    assert.deepStrictEqual(res.afterOrder, ['P_EARLY', 'P_LATE']);
});

test('Value tie-breaking: Higher value wins when priority and deadline are identical', () => {
    const parcels = [
        { id: 'P_VAL_LOW', priority: 'High', deadline: '10:30', value: 400, weight: 2 },
        { id: 'P_VAL_HIGH', priority: 'High', deadline: '10:30', value: 900, weight: 2 }
    ];
    const res = sortParcels(parcels, 'courier_priority');
    assert.deepStrictEqual(res.afterOrder, ['P_VAL_HIGH', 'P_VAL_LOW']);
});

test('Deterministic output: Idempotent results across multiple runs', () => {
    const sample = [
        { id: 'P001', weight: 5, value: 800, deadline: '10:30', priority: 'High' },
        { id: 'P002', weight: 3, value: 500, deadline: '11:00', priority: 'Medium' },
        { id: 'P003', weight: 7, value: 1200, deadline: '10:15', priority: 'High' },
        { id: 'P004', weight: 4, value: 600, deadline: '12:00', priority: 'Low' },
        { id: 'P005', weight: 2, value: 300, deadline: '10:45', priority: 'Medium' }
    ];
    const res1 = sortParcels(sample, 'courier_priority');
    const res2 = sortParcels(sample, 'courier_priority');
    assert.deepStrictEqual(res1.afterOrder, res2.afterOrder);
    // P003 (High, 10:15) should be first, then P001 (High, 10:30)
    assert.strictEqual(res1.afterOrder[0], 'P003');
    assert.strictEqual(res1.afterOrder[1], 'P001');
});

// ----------------------------------------------------
// 2. 0/1 KNAPSACK DYNAMIC PROGRAMMING TESTS
// ----------------------------------------------------
console.log('\n[2/2] Testing 0/1 Knapsack Optimizer (Dynamic Programming)...');

test('Empty parcel list returns 0 value and empty selection', () => {
    const res = solve01Knapsack([], 15);
    assert.strictEqual(res.optimalValue, 0);
    assert.strictEqual(res.selectedParcels.length, 0);
    assert.strictEqual(res.totalWeight, 0);
    assert.strictEqual(res.remainingCapacity, 15);
});

test('Zero capacity returns 0 value and empty selection', () => {
    const parcels = [{ id: 'P1', weight: 5, value: 100 }];
    const res = solve01Knapsack(parcels, 0);
    assert.strictEqual(res.optimalValue, 0);
    assert.strictEqual(res.selectedParcels.length, 0);
    assert.strictEqual(res.remainingCapacity, 0);
});

test('Single parcel fitting inside capacity is selected', () => {
    const parcels = [{ id: 'P1', weight: 4, value: 500 }];
    const res = solve01Knapsack(parcels, 10);
    assert.strictEqual(res.optimalValue, 500);
    assert.strictEqual(res.selectedParcels.length, 1);
    assert.strictEqual(res.selectedParcels[0].id, 'P1');
    assert.strictEqual(res.totalWeight, 4);
    assert.strictEqual(res.remainingCapacity, 6);
});

test('Single parcel heavier than capacity is NOT selected', () => {
    const parcels = [{ id: 'P_HEAVY', weight: 16, value: 2000 }];
    const res = solve01Knapsack(parcels, 15);
    assert.strictEqual(res.optimalValue, 0);
    assert.strictEqual(res.selectedParcels.length, 0);
    assert.strictEqual(res.totalWeight, 0);
    assert.strictEqual(res.remainingCapacity, 15);
});

test('Multiple parcels with known classic knapsack optimal solution', () => {
    // Classic knapsack benchmark: weights [2, 3, 4, 5], values [3, 4, 5, 6], W = 5
    // Items fitting:
    // wt 2 (val 3) + wt 3 (val 4) = wt 5, val 7
    // wt 5 (val 6) = wt 5, val 6
    // Optimal = 7
    const items = [
        { id: 'I1', weight: 2, value: 3 },
        { id: 'I2', weight: 3, value: 4 },
        { id: 'I3', weight: 4, value: 5 },
        { id: 'I4', weight: 5, value: 6 }
    ];
    const res = solve01Knapsack(items, 5);
    assert.strictEqual(res.optimalValue, 7);
    assert.strictEqual(res.totalWeight, 5);
    assert.strictEqual(res.remainingCapacity, 0);
    const selectedIds = res.selectedParcels.map(p => p.id).sort();
    assert.deepStrictEqual(selectedIds, ['I1', 'I2']);
});

test('Courier specification dataset optimal solution validation (W = 15 kg)', () => {
    const courierParcels = [
        { id: 'P001', weight: 5, value: 800, deadline: '10:30', priority: 'High' },
        { id: 'P002', weight: 3, value: 500, deadline: '11:00', priority: 'Medium' },
        { id: 'P003', weight: 7, value: 1200, deadline: '10:15', priority: 'High' },
        { id: 'P004', weight: 4, value: 600, deadline: '12:00', priority: 'Low' },
        { id: 'P005', weight: 2, value: 300, deadline: '10:45', priority: 'Medium' }
    ];
    // Capacity = 15
    // Possible subsets:
    // P003 (7, 1200) + P001 (5, 800) + P002 (3, 500) -> wt 15, value 2500
    // P003 (7, 1200) + P001 (5, 800) + P004 (4, 600) -> wt 16 > 15 (exceeds)
    // P003 (7, 1200) + P004 (4, 600) + P002 (3, 500) -> wt 14, value 2300
    // P001 (5, 800) + P004 (4, 600) + P002 (3, 500) + P005 (2, 300) -> wt 14, value 2200
    // Optimal subset is clearly P001 + P002 + P003 with total weight 15 kg and total value ₹2500!
    const res = solve01Knapsack(courierParcels, 15);
    assert.strictEqual(res.optimalValue, 2500);
    assert.strictEqual(res.totalWeight, 15);
    assert.strictEqual(res.remainingCapacity, 0);
    const selectedIds = res.selectedParcels.map(p => p.id).sort();
    assert.deepStrictEqual(selectedIds, ['P001', 'P002', 'P003']);
});

test('Backtracking produces consistent explanations for all parcels', () => {
    const courierParcels = [
        { id: 'P001', weight: 5, value: 800 },
        { id: 'P002', weight: 3, value: 500 }
    ];
    const res = solve01Knapsack(courierParcels, 5);
    assert.strictEqual(res.parcelDecisions.length, 2);
    res.parcelDecisions.forEach(d => {
        assert(typeof d.reason === 'string' && d.reason.length > 10);
        assert(d.decision === 'SELECTED' || d.decision === 'EXCLUDED');
    });
});

console.log('\n========================================');
console.log(`TEST RESULTS: ${passedTests}/${totalTests} PASSED`);
console.log('========================================\n');

if (passedTests !== totalTests) {
    process.exit(1);
}
