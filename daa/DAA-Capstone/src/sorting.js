/**
 * MINI COURIER PLANNER — Sorting & Prioritization Module
 * Implements deterministic Divide-and-Conquer Merge Sort with multi-tier tie-breaking.
 * Target Time Complexity: O(n log n) Best, Average, and Worst Case. Space Complexity: O(n).
 *
 * Supported Modes:
 * 1. Priority Sorting (High > Medium > Low; tie-breakers: Earlier Deadline -> Higher Value -> ID)
 * 2. Deadline Sorting (Earliest Deadline First; tie-breakers: Priority -> Value -> ID)
 * 3. Value Sorting (Highest Value First; tie-breakers: Lowest Weight -> Priority -> ID)
 * 4. Weight Sorting (Lowest Weight First; tie-breakers: Priority -> Deadline -> ID)
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.CourierSorting = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    /**
     * Map textual or numeric priority to integer weight
     * High = 3, Medium = 2, Low = 1
     */
    function getPriorityWeight(priority) {
        if (typeof priority === 'number') return priority;
        if (!priority) return 1;
        const normalized = String(priority).trim().toLowerCase();
        if (normalized.startsWith('high') || normalized === '3') return 3;
        if (normalized.startsWith('med') || normalized === '2') return 2;
        if (normalized.startsWith('low') || normalized === '1') return 1;
        return 1;
    }

    /**
     * Normalize deadline into minutes from midnight (0..1440)
     */
    function parseDeadline(deadline) {
        if (typeof deadline === 'number') return deadline * 60;
        if (!deadline) return 1440;
        const str = String(deadline).trim();

        if (str.includes(':')) {
            const parts = str.split(':');
            const h = parseInt(parts[0], 10) || 0;
            const m = parseInt(parts[1], 10) || 0;
            return h * 60 + m;
        }

        const slotMatch = str.match(/\d+/);
        if (slotMatch) {
            return parseInt(slotMatch[0], 10) * 60;
        }

        return 1440;
    }

    /**
     * Deterministic Comparator Function
     * Returns:
     *   < 0 if a should come before b
     *   > 0 if b should come before a
     *   0 if identical
     */
    function compareParcels(a, b, criteria = 'courier_priority') {
        const pA = getPriorityWeight(a.priority);
        const pB = getPriorityWeight(b.priority);
        const dA = parseDeadline(a.deadline);
        const dB = parseDeadline(b.deadline);
        const vA = Number(a.value) || 0;
        const vB = Number(b.value) || 0;
        const wA = Number(a.weight) || 0;
        const wB = Number(b.weight) || 0;
        const idA = String(a.parcel_id || a.id || '');
        const idB = String(b.parcel_id || b.id || '');

        const normCriteria = criteria === 'priority' ? 'courier_priority' : criteria;

        // A. Priority Sorting (High > Med > Low -> Earlier Deadline -> Higher Value -> ID)
        if (normCriteria === 'courier_priority') {
            if (pA !== pB) return pB - pA; // High (3) > Med (2) > Low (1)
            if (dA !== dB) return dA - dB; // Earlier deadline first
            if (vA !== vB) return vB - vA; // Higher value first
            if (wA !== wB) return wA - wB; // Lower weight first
            return idA.localeCompare(idB);
        }

        // B. Deadline Sorting (Earliest deadline first -> Priority -> Value -> ID)
        if (normCriteria === 'deadline') {
            if (dA !== dB) return dA - dB; // Earliest deadline first
            if (pA !== pB) return pB - pA; // Priority tie-breaker
            if (vA !== vB) return vB - vA; // Value tie-breaker
            return idA.localeCompare(idB);
        }

        // C. Value Sorting (Highest value first -> Lowest weight -> Priority -> ID)
        if (normCriteria === 'value') {
            if (vA !== vB) return vB - vA; // Highest value first
            if (wA !== wB) return wA - wB; // Lowest weight first (tie-breaker)
            if (pA !== pB) return pB - pA; // Priority tie-breaker
            return idA.localeCompare(idB);
        }

        // D. Weight Sorting (Lowest weight first -> Priority -> Deadline -> ID)
        if (normCriteria === 'weight') {
            if (wA !== wB) return wA - wB; // Lowest weight first
            if (pA !== pB) return pB - pA; // Priority tie-breaker
            if (dA !== dB) return dA - dB; // Deadline tie-breaker
            return idA.localeCompare(idB);
        }

        return compareParcels(a, b, 'courier_priority');
    }

    /**
     * Classic Stable Merge Sort (Divide and Conquer)
     * Real comparison counter incremented on every compareParcels evaluation.
     */
    function mergeSort(arr, criteria, stats = { comparisons: 0 }) {
        if (!Array.isArray(arr) || arr.length <= 1) {
            return (arr || []).slice();
        }

        const mid = Math.floor(arr.length / 2);
        const left = mergeSort(arr.slice(0, mid), criteria, stats);
        const right = mergeSort(arr.slice(mid), criteria, stats);

        return merge(left, right, criteria, stats);
    }

    function merge(left, right, criteria, stats) {
        const result = [];
        let i = 0;
        let j = 0;

        while (i < left.length && j < right.length) {
            stats.comparisons++;
            const cmp = compareParcels(left[i], right[j], criteria);

            if (cmp <= 0) {
                result.push(left[i]);
                i++;
            } else {
                result.push(right[j]);
                j++;
            }
        }

        while (i < left.length) {
            result.push(left[i]);
            i++;
        }
        while (j < right.length) {
            result.push(right[j]);
            j++;
        }

        return result;
    }

    /**
     * Format rationale for why parcel A ranked before parcel B
     */
    function formatCompareReason(winner, loser, criteria) {
        const pWin = winner.priority;
        const pLose = loser.priority;
        const dWin = winner.deadline;
        const dLose = loser.deadline;
        const vWin = winner.value;
        const vLose = loser.value;
        const wWin = winner.weight;
        const wLose = loser.weight;

        const normCriteria = criteria === 'priority' ? 'courier_priority' : criteria;

        if (normCriteria === 'courier_priority') {
            if (getPriorityWeight(pWin) !== getPriorityWeight(pLose)) return `Higher priority: ${pWin} vs ${pLose}`;
            if (parseDeadline(dWin) !== parseDeadline(dLose)) return `Earlier deadline: ${dWin} vs ${dLose}`;
            if (vWin !== vLose) return `Higher value: ₹${vWin} vs ₹${vLose}`;
            return `Deterministic ID tie-breaker`;
        }
        if (normCriteria === 'deadline') {
            if (parseDeadline(dWin) !== parseDeadline(dLose)) return `Earlier deadline: ${dWin} vs ${dLose}`;
            if (getPriorityWeight(pWin) !== getPriorityWeight(pLose)) return `Higher priority: ${pWin} vs ${pLose}`;
            if (vWin !== vLose) return `Higher value: ₹${vWin} vs ₹${vLose}`;
            return `Deterministic ID tie-breaker`;
        }
        if (normCriteria === 'value') {
            if (vWin !== vLose) return `Higher value: ₹${vWin} vs ₹${vLose}`;
            if (wWin !== wLose) return `Lighter weight: ${wWin}kg vs ${wLose}kg`;
            if (getPriorityWeight(pWin) !== getPriorityWeight(pLose)) return `Higher priority: ${pWin} vs ${pLose}`;
            return `Deterministic ID tie-breaker`;
        }
        if (normCriteria === 'weight') {
            if (wWin !== wLose) return `Lighter weight: ${wWin}kg vs ${wLose}kg`;
            if (getPriorityWeight(pWin) !== getPriorityWeight(pLose)) return `Higher priority: ${pWin} vs ${pLose}`;
            return `Deterministic ID tie-breaker`;
        }
        return `Deterministic tie-breaker by ID`;
    }

    /**
     * Primary API Function: sortParcels
     */
    function sortParcels(parcels, criteria = 'courier_priority') {
        const normCriteria = criteria === 'priority' ? 'courier_priority' : criteria;

        if (!Array.isArray(parcels) || parcels.length === 0) {
            return {
                sortedParcels: [],
                beforeOrder: [],
                afterOrder: [],
                positionChanges: [],
                criteria: normCriteria,
                criteriaName: 'No Parcels',
                ruleDetails: 'Input is empty.',
                explanation: 'No parcels provided for sorting.',
                totalComparisons: 0
            };
        }

        const originalList = parcels.map((p, idx) => ({
            ...p,
            originalIndex: idx
        }));
        const beforeOrder = originalList.map(p => p.parcel_id || p.id);

        const stats = { comparisons: 0 };
        const sortedParcels = mergeSort(originalList, normCriteria, stats);
        const afterOrder = sortedParcels.map(p => p.parcel_id || p.id);

        // Compute rank shifts and position differences
        const positionChanges = sortedParcels.map((p, newIndex) => {
            const oldIndex = p.originalIndex;
            const shift = oldIndex - newIndex; // positive means moved up, negative means moved down
            return {
                parcel_id: p.parcel_id || p.id,
                oldIndex: oldIndex,
                newIndex: newIndex,
                shift: shift,
                shiftLabel: shift === 0 ? 'Same' : (shift > 0 ? `▲ +${shift}` : `▼ ${shift}`)
            };
        });

        let criteriaName = 'Priority Sorting (Courier Standard)';
        let ruleDetails = '1. Priority Tier (High > Medium > Low)\n2. Delivery Deadline (Earlier first)\n3. Commercial Value (Higher first)\n4. Deterministic Parcel ID (ASC)';

        if (normCriteria === 'deadline') {
            criteriaName = 'Deadline Sorting (Urgency SLA Mode)';
            ruleDetails = '1. Earliest Deadline ASC\n2. Priority Tier DESC\n3. Package Value DESC\n4. Deterministic Parcel ID ASC';
        } else if (normCriteria === 'value') {
            criteriaName = 'Value Sorting (Revenue Maximization)';
            ruleDetails = '1. Highest Commercial Value (₹) DESC\n2. Lowest Weight (kg) ASC\n3. Priority Tier DESC\n4. Deterministic Parcel ID ASC';
        } else if (normCriteria === 'weight') {
            criteriaName = 'Weight Sorting (Lightest First)';
            ruleDetails = '1. Lowest Weight (kg) ASC\n2. Priority Tier DESC\n3. Earliest Deadline ASC\n4. Deterministic Parcel ID ASC';
        }

        return {
            sortedParcels: sortedParcels,
            beforeOrder: beforeOrder,
            afterOrder: afterOrder,
            positionChanges: positionChanges,
            criteria: normCriteria,
            criteriaName: criteriaName,
            ruleDetails: ruleDetails,
            explanation: `Executed deterministic Divide-and-Conquer Merge Sort [O(n log n)]. Evaluated ${parcels.length} parcels with ${stats.comparisons} actual comparisons. Mode: ${criteriaName}.`,
            totalComparisons: stats.comparisons,
            comparisons: stats.comparisons
        };
    }

    return {
        getPriorityWeight,
        parseDeadline,
        compareParcels,
        mergeSort,
        sortParcels,
        mergeSortParcels: sortParcels,
        formatCompareReason
    };
}));
