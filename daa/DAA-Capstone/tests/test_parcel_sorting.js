/**
 * MINI COURIER PLANNER — Comprehensive Parcel & Sorting Test Suite (JavaScript)
 *
 * Verifies Section 1 to Section 9 Requirements:
 * 1. Parcel Data Model Validation & Error Handling (Weight > 0, Value >= 0, Priority, Deadline HH:MM)
 * 2. Duplicate Parcel ID Prevention
 * 3. Sorting Mode A: Priority Sorting (High > Med > Low, Earlier Deadline, Higher Value, ID)
 * 4. Sorting Mode B: Deadline Sorting (Earliest Deadline, Priority, Value, ID)
 * 5. Sorting Mode C: Value Sorting (Highest Value, Lowest Weight, Priority, ID)
 * 6. Sorting Mode D: Weight Sorting (Lowest Weight, Priority, Deadline, ID)
 * 7. Deterministic Results & Idempotency
 * 8. Empty & Edge Case Input Handling
 * 9. Real Comparison Counting & Position Shift Deltas
 * 10. CRUD Simulation (Add, Edit, Delete)
 */

const assert = require('assert');
const { validateParcel, createParcel, computeParcelStats, parseDeadlineToMinutes, formatMinutesToDeadline, normalizePriority } = require('../src/parcel.js');
const { sortParcels, compareParcels, mergeSort, getPriorityWeight, parseDeadline } = require('../src/sorting.js');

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

console.log('\n========================================================');
console.log('RUNNING PARCEL MANAGEMENT & SORTING TEST SUITE (JS)');
console.log('========================================================\n');

// ----------------------------------------------------
// 1. DATA MODEL & VALIDATION TESTS
// ----------------------------------------------------
console.log('[1/4] Testing Parcel Data Model & Validation Engine...');

test('Valid parcel data passes validation with standardized clean object', () => {
    const raw = {
        parcel_id: 'P099',
        weight: '4.5',
        value: '750',
        deadline: '10:30',
        priority: 'High',
        delivery_location: 'C1'
    };
    const res = validateParcel(raw, []);
    assert.strictEqual(res.isValid, true);
    assert.strictEqual(res.errors.length, 0);
    assert.strictEqual(res.cleanParcel.parcel_id, 'P099');
    assert.strictEqual(res.cleanParcel.weight, 4.5);
    assert.strictEqual(res.cleanParcel.value, 750);
    assert.strictEqual(res.cleanParcel.deadline, '10:30');
    assert.strictEqual(res.cleanParcel.priority, 'High');
    assert.strictEqual(res.cleanParcel.delivery_location, 'C1');
});

test('Weight must be strictly greater than zero (rejects 0 and negative)', () => {
    const zeroWeight = { parcel_id: 'P_ZERO', weight: 0, value: 500, deadline: '11:00', priority: 'Medium', delivery_location: 'C2' };
    const resZero = validateParcel(zeroWeight, []);
    assert.strictEqual(resZero.isValid, false);
    assert.ok(resZero.errors.some(e => e.includes('strictly greater than 0 kg')));

    const negWeight = { parcel_id: 'P_NEG', weight: -3.5, value: 500, deadline: '11:00', priority: 'Medium', delivery_location: 'C2' };
    const resNeg = validateParcel(negWeight, []);
    assert.strictEqual(resNeg.isValid, false);
    assert.ok(resNeg.errors.some(e => e.includes('strictly greater than 0 kg')));
});

test('Value must be non-negative (allows 0, rejects negative)', () => {
    const zeroVal = { parcel_id: 'P_FREE', weight: 2, value: 0, deadline: '11:00', priority: 'Low', delivery_location: 'C1' };
    const resZero = validateParcel(zeroVal, []);
    assert.strictEqual(resZero.isValid, true);
    assert.strictEqual(resZero.cleanParcel.value, 0);

    const negVal = { parcel_id: 'P_NEGVAL', weight: 2, value: -100, deadline: '11:00', priority: 'Low', delivery_location: 'C1' };
    const resNeg = validateParcel(negVal, []);
    assert.strictEqual(resNeg.isValid, false);
    assert.ok(resNeg.errors.some(e => e.includes('non-negative')));
});

test('Priority must be valid (High, Medium, Low)', () => {
    const invalidPri = { parcel_id: 'P_BADPRI', weight: 2, value: 100, deadline: '11:00', priority: 'UrgentSuper', delivery_location: 'C1' };
    const res = validateParcel(invalidPri, []);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('Priority must be one of: High, Medium, or Low')));
});

test('Deadline must use consistent 24-hour HH:MM format', () => {
    const validTimes = ['00:00', '09:45', '10:30', '23:59'];
    validTimes.forEach(t => {
        const res = validateParcel({ parcel_id: 'P_TIME', weight: 1, value: 10, deadline: t, priority: 'Low', delivery_location: 'C1' });
        assert.strictEqual(res.isValid, true, `Failed on valid time ${t}`);
    });

    const invalidTimes = ['25:00', '10:65', 'abc', '1030', '12:0'];
    invalidTimes.forEach(t => {
        const res = validateParcel({ parcel_id: 'P_TIME', weight: 1, value: 10, deadline: t, priority: 'Low', delivery_location: 'C1' });
        assert.strictEqual(res.isValid, false, `Accepted invalid time ${t}`);
        assert.ok(res.errors.some(e => e.includes('Deadline must use a consistent 24-hour time format')));
    });
});

test('Required fields must not be empty', () => {
    const emptyId = { parcel_id: '   ', weight: 2, value: 100, deadline: '11:00', priority: 'Low', delivery_location: 'C1' };
    assert.strictEqual(validateParcel(emptyId, []).isValid, false);

    const emptyLoc = { parcel_id: 'P100', weight: 2, value: 100, deadline: '11:00', priority: 'Low', delivery_location: '  ' };
    assert.strictEqual(validateParcel(emptyLoc, []).isValid, false);
});

test('Duplicate parcel IDs are strictly rejected', () => {
    const existing = [
        { parcel_id: 'P001', weight: 3, value: 300, deadline: '10:00', priority: 'High', delivery_location: 'C1' }
    ];
    const candidate = { parcel_id: 'P001', weight: 5, value: 500, deadline: '11:00', priority: 'Low', delivery_location: 'C2' };
    const res = validateParcel(candidate, existing);
    assert.strictEqual(res.isValid, false);
    assert.ok(res.errors.some(e => e.includes('already exists')));

    // Case-insensitive ID duplication check
    const candidateLower = { parcel_id: 'p001', weight: 5, value: 500, deadline: '11:00', priority: 'Low', delivery_location: 'C2' };
    const resLower = validateParcel(candidateLower, existing);
    assert.strictEqual(resLower.isValid, false);
});

test('Editing allows keeping the existing parcel ID without false duplicate error', () => {
    const existing = [
        { parcel_id: 'P001', weight: 3, value: 300, deadline: '10:00', priority: 'High', delivery_location: 'C1' },
        { parcel_id: 'P002', weight: 4, value: 400, deadline: '11:00', priority: 'Medium', delivery_location: 'C2' }
    ];
    // Editing P001, keeping same ID 'P001'
    const editCandidate = { parcel_id: 'P001', weight: 6, value: 650, deadline: '10:30', priority: 'High', delivery_location: 'C3' };
    const res = validateParcel(editCandidate, existing, 'P001');
    assert.strictEqual(res.isValid, true);
    assert.strictEqual(res.cleanParcel.weight, 6);
});

test('computeParcelStats aggregates counts, weights, values, and priority breakdown', () => {
    const pool = [
        { parcel_id: 'P1', weight: 2, value: 100, deadline: '10:00', priority: 'High' },
        { parcel_id: 'P2', weight: 3, value: 200, deadline: '11:00', priority: 'High' },
        { parcel_id: 'P3', weight: 5, value: 300, deadline: '12:00', priority: 'Medium' },
        { parcel_id: 'P4', weight: 1, value: 50, deadline: '13:00', priority: 'Low' }
    ];
    const stats = computeParcelStats(pool);
    assert.strictEqual(stats.totalCount, 4);
    assert.strictEqual(stats.totalWeight, 11);
    assert.strictEqual(stats.totalValue, 650);
    assert.strictEqual(stats.priorityCounts.High, 2);
    assert.strictEqual(stats.priorityCounts.Medium, 1);
    assert.strictEqual(stats.priorityCounts.Low, 1);
});

// ----------------------------------------------------
// 2. SORTING ALGORITHM TESTS (MODES A, B, C, D)
// ----------------------------------------------------
console.log('\n[2/4] Testing 4 Sorting Modes with Multi-Tier Deterministic Tie-Breakers...');

test('Mode A (Priority Sorting): High > Medium > Low', () => {
    const parcels = [
        { parcel_id: 'P_LOW', priority: 'Low', deadline: '10:00', value: 1000, weight: 1 },
        { parcel_id: 'P_HIGH', priority: 'High', deadline: '12:00', value: 100, weight: 1 },
        { parcel_id: 'P_MED', priority: 'Medium', deadline: '11:00', value: 500, weight: 1 }
    ];
    const res = sortParcels(parcels, 'courier_priority');
    assert.deepStrictEqual(res.afterOrder, ['P_HIGH', 'P_MED', 'P_LOW']);
});

test('Mode A Tie-Breaker: Earlier deadline wins when priorities match', () => {
    const parcels = [
        { parcel_id: 'P_LATE', priority: 'High', deadline: '11:30', value: 1000, weight: 2 },
        { parcel_id: 'P_EARLY', priority: 'High', deadline: '09:45', value: 800, weight: 2 }
    ];
    const res = sortParcels(parcels, 'courier_priority');
    assert.deepStrictEqual(res.afterOrder, ['P_EARLY', 'P_LATE']);
});

test('Mode A Final Tie-Breaker: Higher value wins when priority and deadline match', () => {
    const parcels = [
        { parcel_id: 'P_CHEAP', priority: 'High', deadline: '10:00', value: 400, weight: 2 },
        { parcel_id: 'P_PRICEY', priority: 'High', deadline: '10:00', value: 950, weight: 2 }
    ];
    const res = sortParcels(parcels, 'courier_priority');
    assert.deepStrictEqual(res.afterOrder, ['P_PRICEY', 'P_CHEAP']);
});

test('Mode B (Deadline Sorting): Earliest deadline first', () => {
    const parcels = [
        { parcel_id: 'P_AFTERNOON', deadline: '14:00', priority: 'High', value: 1000, weight: 2 },
        { parcel_id: 'P_MORNING', deadline: '09:30', priority: 'Low', value: 100, weight: 2 },
        { parcel_id: 'P_NOON', deadline: '12:00', priority: 'Medium', value: 500, weight: 2 }
    ];
    const res = sortParcels(parcels, 'deadline');
    assert.deepStrictEqual(res.afterOrder, ['P_MORNING', 'P_NOON', 'P_AFTERNOON']);
});

test('Mode B Tie-Breaker: Priority and value resolve equal deadlines', () => {
    const parcels = [
        { parcel_id: 'P_MED', deadline: '10:00', priority: 'Medium', value: 500, weight: 2 },
        { parcel_id: 'P_HIGH', deadline: '10:00', priority: 'High', value: 200, weight: 2 }
    ];
    const res = sortParcels(parcels, 'deadline');
    assert.deepStrictEqual(res.afterOrder, ['P_HIGH', 'P_MED']);
});

test('Mode C (Value Sorting): Highest commercial value first', () => {
    const parcels = [
        { parcel_id: 'P_MID', value: 600, weight: 3, priority: 'Low' },
        { parcel_id: 'P_MAX', value: 1500, weight: 5, priority: 'High' },
        { parcel_id: 'P_MIN', value: 150, weight: 1, priority: 'Medium' }
    ];
    const res = sortParcels(parcels, 'value');
    assert.deepStrictEqual(res.afterOrder, ['P_MAX', 'P_MID', 'P_MIN']);
});

test('Mode C Tie-Breaker: Lowest weight wins when values are equal', () => {
    const parcels = [
        { parcel_id: 'P_HEAVY', value: 800, weight: 7, priority: 'High' },
        { parcel_id: 'P_LIGHT', value: 800, weight: 2, priority: 'Low' }
    ];
    const res = sortParcels(parcels, 'value');
    assert.deepStrictEqual(res.afterOrder, ['P_LIGHT', 'P_HEAVY']);
});

test('Mode D (Weight Sorting): Lowest weight first', () => {
    const parcels = [
        { parcel_id: 'P_HEAVY', weight: 8, priority: 'High', deadline: '10:00' },
        { parcel_id: 'P_FEATHER', weight: 0.8, priority: 'Low', deadline: '12:00' },
        { parcel_id: 'P_MEDIUM', weight: 3.5, priority: 'Medium', deadline: '11:00' }
    ];
    const res = sortParcels(parcels, 'weight');
    assert.deepStrictEqual(res.afterOrder, ['P_FEATHER', 'P_MEDIUM', 'P_HEAVY']);
});

test('Mode D Tie-Breaker: Priority breaks weight ties', () => {
    const parcels = [
        { parcel_id: 'P_LOW_PRI', weight: 3, priority: 'Low', deadline: '10:00' },
        { parcel_id: 'P_HIGH_PRI', weight: 3, priority: 'High', deadline: '11:00' }
    ];
    const res = sortParcels(parcels, 'weight');
    assert.deepStrictEqual(res.afterOrder, ['P_HIGH_PRI', 'P_LOW_PRI']);
});

// ----------------------------------------------------
// 3. DETERMINISM, COMPARISONS & POSITION DELTAS
// ----------------------------------------------------
console.log('\n[3/4] Testing Determinism, Comparison Counts & Position Deltas...');

test('Deterministic output: Idempotent across repeated sorting passes', () => {
    const dataset = [
        { parcel_id: 'P001', weight: 5, value: 800, deadline: '10:30', priority: 'High' },
        { parcel_id: 'P002', weight: 3, value: 500, deadline: '11:00', priority: 'Medium' },
        { parcel_id: 'P003', weight: 7, value: 1200, deadline: '10:15', priority: 'High' },
        { parcel_id: 'P004', weight: 4, value: 600, deadline: '12:00', priority: 'Low' },
        { parcel_id: 'P005', weight: 2, value: 300, deadline: '10:45', priority: 'Medium' }
    ];

    const pass1 = sortParcels(dataset, 'courier_priority');
    const pass2 = sortParcels(dataset, 'courier_priority');
    assert.deepStrictEqual(pass1.afterOrder, pass2.afterOrder);
    assert.strictEqual(pass1.totalComparisons, pass2.totalComparisons);
});

test('Sorting records genuine, non-zero comparison count', () => {
    const dataset = [
        { parcel_id: 'A', priority: 'Low', deadline: '12:00', value: 100, weight: 1 },
        { parcel_id: 'B', priority: 'High', deadline: '10:00', value: 200, weight: 2 },
        { parcel_id: 'C', priority: 'Medium', deadline: '11:00', value: 150, weight: 1.5 },
        { parcel_id: 'D', priority: 'High', deadline: '09:00', value: 300, weight: 3 }
    ];
    const res = sortParcels(dataset, 'courier_priority');
    assert.ok(res.totalComparisons > 0, 'Total comparisons should be strictly greater than 0');
    assert.ok(res.totalComparisons <= 4 * Math.ceil(Math.log2(4)) * 2, 'Comparisons should fall within O(n log n) bounds');
});

test('Position changes calculate accurate rank shifts', () => {
    // Initial order: P1, P2
    // After sorting, P2 moves up to rank 0 (shift +1), P1 moves down to rank 1 (shift -1)
    const dataset = [
        { parcel_id: 'P1', priority: 'Low', deadline: '12:00', value: 100, weight: 1 },
        { parcel_id: 'P2', priority: 'High', deadline: '10:00', value: 200, weight: 1 }
    ];
    const res = sortParcels(dataset, 'courier_priority');
    assert.strictEqual(res.afterOrder[0], 'P2');
    assert.strictEqual(res.afterOrder[1], 'P1');

    const changeP2 = res.positionChanges.find(c => c.parcel_id === 'P2');
    const changeP1 = res.positionChanges.find(c => c.parcel_id === 'P1');

    assert.strictEqual(changeP2.shift, 1);
    assert.strictEqual(changeP2.shiftLabel, '▲ +1');
    assert.strictEqual(changeP1.shift, -1);
    assert.strictEqual(changeP1.shiftLabel, '▼ -1');
});

test('Empty parcel list returns gracefully without crashing', () => {
    const res = sortParcels([], 'courier_priority');
    assert.strictEqual(res.sortedParcels.length, 0);
    assert.strictEqual(res.totalComparisons, 0);
    assert.deepStrictEqual(res.beforeOrder, []);
    assert.deepStrictEqual(res.afterOrder, []);
});

// ----------------------------------------------------
// 4. CRUD OPERATIONS SIMULATION
// ----------------------------------------------------
console.log('\n[4/4] Testing CRUD Operations Simulation (Add, Edit, Delete)...');

test('CRUD lifecycle: Ingest -> Add -> Edit -> Delete maintains consistency', () => {
    let pool = [
        { parcel_id: 'P001', weight: 5, value: 800, deadline: '10:30', priority: 'High', delivery_location: 'C1' },
        { parcel_id: 'P002', weight: 3, value: 500, deadline: '11:00', priority: 'Medium', delivery_location: 'C2' }
    ];
    assert.strictEqual(pool.length, 2);

    // 1. ADD Operation with validation
    const newParcelData = { parcel_id: 'P003', weight: 4, value: 700, deadline: '09:45', priority: 'High', delivery_location: 'C3' };
    const addVal = validateParcel(newParcelData, pool, null);
    assert.strictEqual(addVal.isValid, true);
    pool.push(addVal.cleanParcel);
    assert.strictEqual(pool.length, 3);
    assert.ok(pool.some(p => p.parcel_id === 'P003'));

    // 2. EDIT Operation with validation (modifying P002 weight and value)
    const editParcelData = { parcel_id: 'P002', weight: 3.5, value: 550, deadline: '11:15', priority: 'Medium', delivery_location: 'C2' };
    const editVal = validateParcel(editParcelData, pool, 'P002');
    assert.strictEqual(editVal.isValid, true);
    const editIdx = pool.findIndex(p => p.parcel_id === 'P002');
    pool[editIdx] = editVal.cleanParcel;
    assert.strictEqual(pool[editIdx].weight, 3.5);
    assert.strictEqual(pool[editIdx].value, 550);

    // 3. DELETE Operation
    const deleteId = 'P001';
    pool = pool.filter(p => p.parcel_id !== deleteId);
    assert.strictEqual(pool.length, 2);
    assert.ok(!pool.some(p => p.parcel_id === 'P001'));

    // 4. Verification that modified pool sorts cleanly
    const sortRes = sortParcels(pool, 'courier_priority');
    assert.strictEqual(sortRes.sortedParcels.length, 2);
    // P003 (High) should rank first over P002 (Medium)
    assert.strictEqual(sortRes.afterOrder[0], 'P003');
    assert.strictEqual(sortRes.afterOrder[1], 'P002');
});

console.log('\n========================================================');
console.log(`TEST SUMMARY: ${passedTests}/${totalTests} PASSED`);
console.log('========================================================\n');

if (passedTests !== totalTests) {
    process.exit(1);
}
