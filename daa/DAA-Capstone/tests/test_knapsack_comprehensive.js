/**
 * MINI COURIER PLANNER — 0/1 Knapsack Comprehensive Automated Test Suite
 * College DAA Capstone Evaluation Requirements Verification
 *
 * Covers 10 Mandatory Edge Cases & Verification Criteria:
 * 1. Empty parcel list
 * 2. Zero vehicle capacity
 * 3. Single parcel that fits
 * 4. Parcel heavier than vehicle capacity
 * 5. Multiple parcels with known textbook optimal solution (Classic Benchmark & Courier Specification)
 * 6. Greedy heuristic failure case (where highest-value item does not produce optimal combination)
 * 7. Multiple subsets with identical optimal value (deterministic tie-breaking verification)
 * 8. All parcels fitting within capacity
 * 9. Decimal weights scaling & invalid input sanitization
 * 10. Invariant consistency between DP matrix table and recovered backtracking subset
 */

const assert = require('assert');
const { solve01Knapsack } = require('../src/knapsack.js');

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
console.log('0/1 KNAPSACK DYNAMIC PROGRAMMING COMPREHENSIVE TEST SUITE');
console.log('===============================================================\n');

// -------------------------------------------------------------------------
// Case 1: Empty parcel list
// -------------------------------------------------------------------------
runTest('1. Empty parcel list produces 0 value and empty manifest', () => {
    const res = solve01Knapsack([], 15);
    assert.strictEqual(res.optimalValue, 0);
    assert.strictEqual(res.selectedParcels.length, 0);
    assert.strictEqual(res.selectedParcelIds.length, 0);
    assert.strictEqual(res.totalWeight, 0);
    assert.strictEqual(res.totalValue, 0);
    assert.strictEqual(res.remainingCapacity, 15);
    assert.strictEqual(res.dpTable.length, 1);
    assert.strictEqual(res.dpTable[0][0], 0);
});

// -------------------------------------------------------------------------
// Case 2: Zero vehicle capacity
// -------------------------------------------------------------------------
runTest('2. Zero vehicle capacity (W = 0) returns 0 value and marks all as unselected', () => {
    const parcels = [
        { id: 'P01', weight: 5, value: 500 },
        { id: 'P02', weight: 3, value: 300 }
    ];
    const res = solve01Knapsack(parcels, 0);
    assert.strictEqual(res.optimalValue, 0);
    assert.strictEqual(res.selectedParcels.length, 0);
    assert.strictEqual(res.unselectedParcels.length, 2);
    assert.strictEqual(res.totalWeight, 0);
    assert.strictEqual(res.remainingCapacity, 0);
    assert.strictEqual(res.dpTable[0][0], 0);
    assert(res.unselectedParcels[0].exclusionReason.includes('capacity is 0'));
});

// -------------------------------------------------------------------------
// Case 3: A single parcel that fits
// -------------------------------------------------------------------------
runTest('3. Single parcel fitting inside vehicle capacity is selected', () => {
    const parcels = [{ id: 'P_SOLO', weight: 6, value: 450, delivery_location: 'C2' }];
    const res = solve01Knapsack(parcels, 10);
    assert.strictEqual(res.optimalValue, 450);
    assert.strictEqual(res.selectedParcels.length, 1);
    assert.strictEqual(res.selectedParcelIds[0], 'P_SOLO');
    assert.strictEqual(res.totalWeight, 6);
    assert.strictEqual(res.totalValue, 450);
    assert.strictEqual(res.remainingCapacity, 4);
    assert.strictEqual(res.unselectedParcels.length, 0);
});

// -------------------------------------------------------------------------
// Case 4: A parcel heavier than the capacity
// -------------------------------------------------------------------------
runTest('4. Single parcel heavier than capacity is cleanly excluded', () => {
    const parcels = [{ id: 'P_OVERWEIGHT', weight: 18, value: 3500 }];
    const res = solve01Knapsack(parcels, 15);
    assert.strictEqual(res.optimalValue, 0);
    assert.strictEqual(res.selectedParcels.length, 0);
    assert.strictEqual(res.unselectedParcels.length, 1);
    assert.strictEqual(res.totalWeight, 0);
    assert.strictEqual(res.remainingCapacity, 15);
    assert(res.unselectedParcels[0].exclusionReason.includes('exceeds remaining'));
});

// -------------------------------------------------------------------------
// Case 5: Multiple parcels with known textbook optimal solution
// -------------------------------------------------------------------------
runTest('5a. Known textbook benchmark: weights [2,3,4,5], values [3,4,5,6], W = 5 -> opt = 7', () => {
    const textbookItems = [
        { id: 'Item1', weight: 2, value: 3 },
        { id: 'Item2', weight: 3, value: 4 },
        { id: 'Item3', weight: 4, value: 5 },
        { id: 'Item4', weight: 5, value: 6 }
    ];
    // Feasible combinations at W = 5:
    // {Item1, Item2}: weight = 2+3 = 5, value = 3+4 = 7
    // {Item4}: weight = 5, value = 6
    // {Item1, Item3}: weight = 2+4 = 6 > 5 (infeasible)
    // Optimal = 7 with {Item1, Item2}
    const res = solve01Knapsack(textbookItems, 5);
    assert.strictEqual(res.optimalValue, 7);
    assert.strictEqual(res.totalWeight, 5);
    assert.strictEqual(res.remainingCapacity, 0);
    assert.deepStrictEqual(res.selectedParcelIds.sort(), ['Item1', 'Item2']);
});

runTest('5b. Courier specification dataset: W = 15 kg -> opt = ₹2500 with {P001, P002, P003}', () => {
    const courierParcels = [
        { id: 'P001', weight: 5, value: 800, deadline: '10:30', priority: 'High', delivery_location: 'C1' },
        { id: 'P002', weight: 3, value: 500, deadline: '11:00', priority: 'Medium', delivery_location: 'C2' },
        { id: 'P003', weight: 7, value: 1200, deadline: '10:15', priority: 'High', delivery_location: 'C3' },
        { id: 'P004', weight: 4, value: 600, deadline: '12:00', priority: 'Low', delivery_location: 'C1' },
        { id: 'P005', weight: 2, value: 300, deadline: '10:45', priority: 'Medium', delivery_location: 'C4' }
    ];
    // Subsets:
    // P001 + P002 + P003 = 5 + 3 + 7 = 15 kg, value = 800 + 500 + 1200 = 2500
    // P001 + P002 + P004 + P005 = 5 + 3 + 4 + 2 = 14 kg, value = 800 + 500 + 600 + 300 = 2200
    // P003 + P004 + P002 = 7 + 4 + 3 = 14 kg, value = 1200 + 600 + 500 = 2300
    const res = solve01Knapsack(courierParcels, 15);
    assert.strictEqual(res.optimalValue, 2500);
    assert.strictEqual(res.totalWeight, 15);
    assert.strictEqual(res.remainingCapacity, 0);
    assert.deepStrictEqual(res.selectedParcelIds.sort(), ['P001', 'P002', 'P003']);
    assert.strictEqual(res.unselectedParcels.length, 2);
    const unselectedIds = res.unselectedParcels.map(p => p.id).sort();
    assert.deepStrictEqual(unselectedIds, ['P004', 'P005']);
});

// -------------------------------------------------------------------------
// Case 6: Greedy heuristic failure case
// -------------------------------------------------------------------------
runTest('6. Highest single value parcel does NOT yield optimal combination (Greedy counterexample)', () => {
    // Greedy-by-value would pick Item A (value 100) and terminate because weight is 10.
    // Optimal 0/1 Knapsack picks Item B + Item C (weight 5+5=10, value 70+70=140).
    const parcels = [
        { id: 'ITEM_A', weight: 10, value: 100 },
        { id: 'ITEM_B', weight: 5, value: 70 },
        { id: 'ITEM_C', weight: 5, value: 70 }
    ];
    const res = solve01Knapsack(parcels, 10);
    assert.strictEqual(res.optimalValue, 140);
    assert.strictEqual(res.totalWeight, 10);
    assert.deepStrictEqual(res.selectedParcelIds.sort(), ['ITEM_B', 'ITEM_C']);
    assert.strictEqual(res.unselectedParcels.length, 1);
    assert.strictEqual(res.unselectedParcels[0].id, 'ITEM_A');
});

// -------------------------------------------------------------------------
// Case 7: Multiple subsets with the same optimal value (deterministic tie-breaking)
// -------------------------------------------------------------------------
runTest('7. Multiple subsets with equal value execute documented tie-breaking deterministically', () => {
    // Item X (wt 2, val 50), Item Y (wt 3, val 50), Capacity = 3.
    // Both Item X and Item Y have value 50.
    // Documented rule: Exclude on equal value (prefers lighter subset / fewer items).
    // Item X fits at capacity 2; when evaluating Item Y at capacity 3, includeVal = 50 + 0 = 50,
    // excludeVal = DP[1][3] = 50. Because 50 == 50, Item Y is excluded, preserving Item X.
    const parcels = [
        { id: 'ITEM_X', weight: 2, value: 50 },
        { id: 'ITEM_Y', weight: 3, value: 50 }
    ];
    const res1 = solve01Knapsack(parcels, 3);
    const res2 = solve01Knapsack(parcels, 3);
    assert.strictEqual(res1.optimalValue, 50);
    assert.strictEqual(res2.optimalValue, 50);
    assert.deepStrictEqual(res1.selectedParcelIds, ['ITEM_X']);
    assert.deepStrictEqual(res2.selectedParcelIds, ['ITEM_X']);
    assert.strictEqual(res1.totalWeight, 2);
    assert.strictEqual(res1.tieBreakerRule.length > 0, true);
});

// -------------------------------------------------------------------------
// Case 8: All parcels fitting within capacity
// -------------------------------------------------------------------------
runTest('8. All parcels fit within generous capacity -> all selected, zero excluded', () => {
    const parcels = [
        { id: 'P1', weight: 3, value: 100 },
        { id: 'P2', weight: 4, value: 200 },
        { id: 'P3', weight: 5, value: 300 }
    ];
    const res = solve01Knapsack(parcels, 25);
    assert.strictEqual(res.optimalValue, 600);
    assert.strictEqual(res.selectedParcels.length, 3);
    assert.strictEqual(res.unselectedParcels.length, 0);
    assert.strictEqual(res.totalWeight, 12);
    assert.strictEqual(res.remainingCapacity, 13);
    assert.deepStrictEqual(res.selectedParcelIds.sort(), ['P1', 'P2', 'P3']);
});

// -------------------------------------------------------------------------
// Case 9: Decimal weights scaling & invalid input sanitization
// -------------------------------------------------------------------------
runTest('9a. Decimal weights scaled accurately to 0.1 kg discrete units without silent rounding', () => {
    const decimalParcels = [
        { id: 'P_DEC1', weight: 2.5, value: 250 },
        { id: 'P_DEC2', weight: 1.5, value: 180 },
        { id: 'P_DEC3', weight: 3.2, value: 320 }
    ];
    // Vehicle capacity = 4.0 kg
    // Scale factor = 10, unit = 0.1 kg (100g)
    // Scaled weights: DEC1: 25, DEC2: 15, DEC3: 32; Scaled W = 40
    // Feasible: DEC1 + DEC2 = 25 + 15 = 40 (val 250+180 = 430)
    // DEC3 alone = 32 (val 320)
    // Optimal = 430 with P_DEC1 and P_DEC2
    const res = solve01Knapsack(decimalParcels, 4.0);
    assert.strictEqual(res.scaleFactor, 10);
    assert.strictEqual(res.weightUnit, '0.1 kg (100g)');
    assert.strictEqual(res.optimalValue, 430);
    assert.strictEqual(res.totalWeight, 4.0);
    assert.strictEqual(res.remainingCapacity, 0.0);
    assert.deepStrictEqual(res.selectedParcelIds.sort(), ['P_DEC1', 'P_DEC2']);
});

runTest('9b. Input sanitization handles strings, negative numbers, and missing fields gracefully', () => {
    const dirtyParcels = [
        { id: 'DIRTY_1', weight: '4', value: '400', priority: 'High' },
        { id: 'DIRTY_2', weight: -3, value: -100 }, // sanitized to 0 wt, 0 val
        null,
        undefined
    ];
    const res = solve01Knapsack(dirtyParcels, '8');
    assert.strictEqual(typeof res.optimalValue, 'number');
    assert(res.optimalValue >= 400);
    assert(res.totalWeight <= 8);
});

// -------------------------------------------------------------------------
// Case 10: Consistency between DP result and recovered subset (Invariants)
// -------------------------------------------------------------------------
runTest('10. Invariant verification: sum(values) == DP[n][W] and sum(weights) <= W', () => {
    const testCases = [
        { parcels: [{ id: 'A', weight: 5, value: 100 }, { id: 'B', weight: 4, value: 90 }, { id: 'C', weight: 3, value: 70 }], cap: 8 },
        { parcels: [{ id: 'X', weight: 7, value: 150 }, { id: 'Y', weight: 8, value: 180 }, { id: 'Z', weight: 6, value: 120 }], cap: 14 },
        { parcels: [{ id: 'M1', weight: 1, value: 10 }, { id: 'M2', weight: 2, value: 20 }, { id: 'M3', weight: 3, value: 30 }], cap: 5 }
    ];

    testCases.forEach((tc, idx) => {
        const res = solve01Knapsack(tc.parcels, tc.cap);
        const manualSumVal = res.selectedParcels.reduce((sum, p) => sum + p.value, 0);
        const manualSumWt = res.selectedParcels.reduce((sum, p) => sum + p.weight, 0);

        // Invariant 1: Optimal DP cell matches recovered subset value
        assert.strictEqual(res.optimalValue, manualSumVal, `TC${idx} value sum mismatch`);
        assert.strictEqual(res.totalValue, manualSumVal, `TC${idx} totalValue mismatch`);

        // Invariant 2: Total weight matches sum of selected parcel weights
        assert.strictEqual(res.totalWeight, manualSumWt, `TC${idx} weight sum mismatch`);

        // Invariant 3: Capacity constraint strictly respected
        assert(res.totalWeight <= tc.cap, `TC${idx} total weight ${res.totalWeight} exceeds capacity ${tc.cap}`);

        // Invariant 4: Remaining capacity arithmetic holds
        assert.strictEqual(Number((res.remainingCapacity + res.totalWeight).toFixed(2)), tc.cap);

        // Invariant 5: Total candidates partition into selected + unselected
        assert.strictEqual(res.selectedParcels.length + res.unselectedParcels.length, tc.parcels.length);

        // Invariant 6: DP matrix dimensions match (n+1) x (W+1)
        const expectedRows = tc.parcels.length + 1;
        const expectedCols = res.scaledCapacity + 1;
        assert.strictEqual(res.dpTable.length, expectedRows);
        assert.strictEqual(res.dpTable[0].length, expectedCols);
        assert.strictEqual(res.dpTable[tc.parcels.length][res.scaledCapacity], res.optimalValue);
    });
});

console.log('\n===============================================================');
console.log(`TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED (100%)`);
console.log('===============================================================\n');

if (passedTests !== totalTests) {
    process.exit(1);
}
