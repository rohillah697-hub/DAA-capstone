/**
 * MINI COURIER PLANNER — 0/1 Knapsack Dynamic Programming Optimizer
 *
 * Implements genuine 2D Dynamic Programming algorithm for discrete vehicle payload optimization:
 * - State: DP[i][w] = maximum achievable value using first i parcels within capacity w
 * - Recurrence:
 *     DP[0][w] = 0, DP[i][0] = 0
 *     DP[i][w] = DP[i-1][w]                                    if weight[i] > w
 *     DP[i][w] = max(DP[i-1][w], value[i] + DP[i-1][w-weight[i]]) otherwise
 * - Backtracking: Recovers optimal subset with documented deterministic tie-breaking
 * - Integer Weight Scaling: Converts fractional weights (e.g. 0.5 kg, 2.5 kg) to exact integer subproblems
 * - Decoupled & Deterministic: Evaluates canonical parcel ordering independently of UI sorting views
 * - Time Complexity: O(n · W) pseudo-polynomial
 * - Space Complexity: O(n · W) auxiliary table matrix
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.CourierKnapsack = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    /**
     * Determine optimal scaling factor so decimal weights become exact integers.
     * Scale 1: all integer weights (unit = 1 kg)
     * Scale 10: 1 decimal place (unit = 0.1 kg / 100g)
     * Scale 100: 2 decimal places (unit = 0.01 kg / 10g)
     */
    function determineScaleFactor(parcels, capacity) {
        let maxDecimals = 0;

        function getDecimals(num) {
            if (!num || isNaN(num)) return 0;
            const str = String(num).trim();
            if (str.includes('.')) {
                return str.split('.')[1].length;
            }
            return 0;
        }

        maxDecimals = Math.max(maxDecimals, getDecimals(capacity));
        parcels.forEach(p => {
            maxDecimals = Math.max(maxDecimals, getDecimals(p.weight));
        });

        if (maxDecimals === 0) return { scale: 1, unit: '1 kg', step: 1 };
        if (maxDecimals === 1) return { scale: 10, unit: '0.1 kg (100g)', step: 0.1 };
        return { scale: 100, unit: '0.01 kg (10g)', step: 0.01 };
    }

    /**
     * Primary 0/1 Knapsack DP Solver
     *
     * @param {Array} parcels - List of candidate parcel objects
     * @param {number} capacity - Vehicle payload capacity limit W in kg
     * @returns {Object} Complete DP solution, matrix, selected/unselected sets, and proofs
     */
    function solve01Knapsack(parcels, capacity) {
        const rawCap = Number(capacity);
        const W_float = Math.max(0, isNaN(rawCap) ? 0 : rawCap);

        // Filter and sanitize parcels
        const rawList = Array.isArray(parcels) ? parcels.filter(p => p && typeof p === 'object') : [];

        // Canonical deterministic ordering by parcel_id ASC
        // Ensures identical, reproducible DP table rows regardless of user sorting tab views
        const canonicalParcels = rawList.map((p, idx) => ({
            id: String(p.parcel_id || p.id || `P${String(idx + 1).padStart(3, '0')}`).trim(),
            parcel_id: String(p.parcel_id || p.id || `P${String(idx + 1).padStart(3, '0')}`).trim(),
            weight: Math.max(0, Number(p.weight) || 0),
            value: Math.max(0, Number(p.value) || 0),
            priority: p.priority || 'Medium',
            deadline: p.deadline || '12:00',
            delivery_location: p.delivery_location || p.destination || 'C1',
            originalIndex: idx
        })).sort((a, b) => a.parcel_id.localeCompare(b.parcel_id));

        const n = canonicalParcels.length;

        // Decimal weight scaling
        const { scale, unit, step } = determineScaleFactor(canonicalParcels, W_float);
        const W = Math.round(W_float * scale);

        // Handle edge cases: 0 capacity or empty parcel list
        if (n === 0 || W === 0) {
            const emptyDP = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0));
            return {
                capacity: W_float,
                scaledCapacity: W,
                scaleFactor: scale,
                weightUnit: unit,
                itemCount: n,
                parcels: canonicalParcels,
                dpTable: emptyDP,
                optimalValue: 0,
                selectedParcelIds: [],
                selectedParcels: [],
                unselectedParcels: canonicalParcels.map(p => ({
                    ...p,
                    exclusionReason: W === 0 ? 'Vehicle capacity is 0 kg.' : 'No parcels available.'
                })),
                totalWeight: 0,
                totalValue: 0,
                remainingCapacity: W_float,
                utilizationPercent: 0.0,
                backtrackingPath: [{ i: n, w: 0 }],
                parcelDecisions: canonicalParcels.map(p => ({
                    parcelId: p.id,
                    parcel: p,
                    selected: false,
                    decision: 'EXCLUDED',
                    reason: W === 0 ? 'Vehicle capacity is 0 kg.' : 'Input parcel set is empty.',
                    subproblemFormula: 'Capacity constraint W = 0',
                    remainingCapacityAfter: 0
                })),
                columnCapacities: [0],
                tieBreakerRule: 'Exclude on equal value (prefers lighter subset / fewer items)',
                status: 'OPTIMAL 0/1 KNAPSACK SOLUTION',
                complexity: {
                    time: `O(n · W) = ${n} × ${W + 1} = ${n * (W + 1)} operations`,
                    space: `O(n · W) = (${n + 1}) × (${W + 1}) table cells`,
                    pseudoPolynomialNote: 'Linear in numeric capacity W, exponential in capacity bit-length.'
                }
            };
        }

        // ----------------------------------------------------
        // Allocate and Fill 2D DP Matrix Table
        // DP[i][w]: max value achievable from first i items within capacity w
        // ----------------------------------------------------
        const dp = Array.from({ length: n + 1 }, () => new Array(W + 1).fill(0));

        // Base cases: DP[0][w] = 0 and DP[i][0] = 0 are implicitly satisfied.

        // State Transitions
        for (let i = 1; i <= n; i++) {
            const item = canonicalParcels[i - 1];
            const wi = Math.round(item.weight * scale);
            const vi = item.value;

            for (let w = 0; w <= W; w++) {
                if (wi > w) {
                    // Item i exceeds available subproblem capacity w -> must be excluded
                    dp[i][w] = dp[i - 1][w];
                } else {
                    // Item i fits: choose maximum between excluding vs including item i
                    const excludeVal = dp[i - 1][w];
                    const includeVal = vi + dp[i - 1][w - wi];
                    dp[i][w] = Math.max(excludeVal, includeVal);
                }
            }
        }

        const optimalValue = dp[n][W];

        // ----------------------------------------------------
        // Backtracking Path Reconstruction
        // Deterministic Tie-Breaker: When inclusion and exclusion yield
        // identical value, exclude item i (prefers lighter subset / fewer items).
        // ----------------------------------------------------
        const selectedParcels = [];
        const unselectedParcels = [];
        const backtrackingPath = [];
        const parcelDecisions = [];

        let curr_w = W;

        for (let i = n; i >= 1; i--) {
            const item = canonicalParcels[i - 1];
            const wi = Math.round(item.weight * scale);
            const vi = item.value;

            backtrackingPath.push({ i, w: curr_w, actualW: Number((curr_w / scale).toFixed(2)) });

            const currentCellVal = dp[i][curr_w];
            const previousCellVal = dp[i - 1][curr_w];

            // If cell value differs from row above, item i was strictly chosen
            if (curr_w >= wi && currentCellVal !== previousCellVal) {
                selectedParcels.push(item);
                parcelDecisions.push({
                    parcelId: item.id,
                    parcel: item,
                    selected: true,
                    decision: 'SELECTED',
                    reason: `Selected because DP[${i}][${curr_w}] (₹${currentCellVal}) > DP[${i - 1}][${curr_w}] (₹${previousCellVal}). Adding ${item.id} (+₹${vi}, ${item.weight} kg) yields the global optimal subproblem solution.`,
                    subproblemFormula: `DP[${i}][${curr_w}] = max(${previousCellVal}, ₹${vi} + DP[${i - 1}][${curr_w - wi}]) = ₹${currentCellVal}`,
                    remainingCapacityAfter: Number(((curr_w - wi) / scale).toFixed(2))
                });
                curr_w -= wi;
            } else {
                let reason = '';
                let formula = '';
                if (wi > curr_w) {
                    reason = `Excluded because parcel weight (${item.weight} kg) exceeds remaining subproblem capacity (${(curr_w / scale).toFixed(1)} kg).`;
                    formula = `Weight ${item.weight} kg > Available ${(curr_w / scale).toFixed(1)} kg`;
                } else {
                    reason = `Excluded because DP[${i}][${curr_w}] equals DP[${i - 1}][${curr_w}] (₹${currentCellVal}). Omitting ${item.id} achieves an equal or superior value without consuming ${item.weight} kg.`;
                    formula = `DP[${i}][${curr_w}] = DP[${i - 1}][${curr_w}] = ₹${currentCellVal}`;
                }

                unselectedParcels.push({
                    ...item,
                    exclusionReason: reason
                });

                parcelDecisions.push({
                    parcelId: item.id,
                    parcel: item,
                    selected: false,
                    decision: 'EXCLUDED',
                    reason: reason,
                    subproblemFormula: formula,
                    remainingCapacityAfter: Number((curr_w / scale).toFixed(2))
                });
            }
        }

        backtrackingPath.push({ i: 0, w: curr_w, actualW: Number((curr_w / scale).toFixed(2)) });

        // Restore natural ascending order
        selectedParcels.reverse();
        unselectedParcels.reverse();
        parcelDecisions.reverse();

        // Exact metrics calculation
        const totalWeight = Number(selectedParcels.reduce((sum, p) => sum + p.weight, 0).toFixed(2));
        const totalValue = selectedParcels.reduce((sum, p) => sum + p.value, 0);
        const remainingCapacity = Number(Math.max(0, W_float - totalWeight).toFixed(2));
        const utilizationPercent = W_float > 0 ? Number(((totalWeight / W_float) * 100).toFixed(1)) : 0.0;

        // Generate column capacity headers
        const columnCapacities = [];
        for (let col = 0; col <= W; col++) {
            columnCapacities.push(Number((col / scale).toFixed(2)));
        }

        return {
            capacity: W_float,
            scaledCapacity: W,
            scaleFactor: scale,
            weightUnit: unit,
            itemCount: n,
            parcels: canonicalParcels,
            dpTable: dp,
            optimalValue: optimalValue,
            selectedParcelIds: selectedParcels.map(p => p.id),
            selectedParcels: selectedParcels,
            unselectedParcels: unselectedParcels,
            totalWeight: totalWeight,
            totalValue: totalValue,
            remainingCapacity: remainingCapacity,
            utilizationPercent: utilizationPercent,
            backtrackingPath: backtrackingPath,
            parcelDecisions: parcelDecisions,
            allParcelsWithDecisions: parcelDecisions,
            columnCapacities: columnCapacities,
            tieBreakerRule: 'Exclude on equal value (prefers lighter subset / fewer items)',
            status: 'OPTIMAL 0/1 KNAPSACK SOLUTION',
            complexity: {
                time: `O(n · W) = ${n} × ${W + 1} = ${n * (W + 1)} operations`,
                space: `O(n · W) = (${n + 1}) × (${W + 1}) table cells`,
                pseudoPolynomialNote: 'Linear in numeric capacity W, exponential in capacity bit-length.'
            }
        };
    }

    return {
        solve01Knapsack,
        knapsack01DP: solve01Knapsack,
        determineScaleFactor
    };
}));
