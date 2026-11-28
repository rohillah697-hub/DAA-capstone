/**
 * MINI COURIER PLANNER — Complete Integrated Courier-Planning Pipeline
 * Design & Analysis of Algorithms Capstone Project
 *
 * End-to-end 7-Stage Algorithmic Pipeline:
 * Stage 1: Parcel Ingestion & Schema Validation
 * Stage 2: Merge Sort Priority & SLA Ordering (O(n log n))
 * Stage 3: 0/1 Knapsack Dynamic Programming Payload Optimization (O(n · W))
 * Stage 4: Destination Extraction, Deduplication & Graph Node Verification
 * Stage 5: Dijkstra Single-Source Shortest Paths & Pairwise Road Distances (O((V + E) log V))
 * Stage 6: Nearest-Neighbor TSP Closed-Loop Route Approximation (O(K · (V + E) log V + K²))
 * Stage 7: Final Courier Dispatch Manifest Generation & Multi-Stage Status Packaging
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define(['./parcel', './sorting', './knapsack', './graph'], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory(
            require('./parcel'),
            require('./sorting'),
            require('./knapsack'),
            require('./graph')
        );
    } else {
        root.CourierPipeline = factory(
            root.CourierParcel,
            root.CourierSorting,
            root.CourierKnapsack,
            root.CourierGraph
        );
    }
}(typeof self !== 'undefined' ? self : this, function (CourierParcel, CourierSorting, CourierKnapsack, CourierGraph) {

    /**
     * Executes the complete 7-stage courier planning pipeline safely and deterministically.
     *
     * @param {Object} options Configuration options
     * @param {Array} options.parcels Raw parcel candidates list
     * @param {number} options.vehicleCapacity Maximum payload capacity in kg (W)
     * @param {string} options.sortCriteria Sorting mode ('courier_priority', 'deadline', 'value', 'weight')
     * @param {Object} options.graph Weighted road network graph (defaults to DEFAULT_NETWORK)
     * @param {string} options.depot Starting/return hub node ID (defaults to 'Depot')
     * @returns {Object} Comprehensive pipeline execution result
     */
    function runCompleteCourierPipeline(options = {}) {
        const startTime = (typeof performance !== 'undefined' && performance.now)
            ? performance.now()
            : Date.now();

        const parcels = options.parcels || [];
        const vehicleCapacity = (options.vehicleCapacity !== undefined && options.vehicleCapacity !== null)
            ? Number(options.vehicleCapacity)
            : 15;
        const sortCriteria = options.sortCriteria || 'courier_priority';
        const graph = options.graph || CourierGraph.DEFAULT_NETWORK;
        const depot = options.depot || 'Depot';

        const stages = [
            { step: 1, name: 'Parcel Ingestion & Validation', status: 'PENDING', message: '', runtimeMs: 0 },
            { step: 2, name: 'SLA Prioritization (Merge Sort)', status: 'PENDING', message: '', runtimeMs: 0 },
            { step: 3, name: 'Payload Optimization (0/1 Knapsack)', status: 'PENDING', message: '', runtimeMs: 0 },
            { step: 4, name: 'Delivery Location Deduplication', status: 'PENDING', message: '', runtimeMs: 0 },
            { step: 5, name: 'Shortest Road Paths (Dijkstra)', status: 'PENDING', message: '', runtimeMs: 0 },
            { step: 6, name: 'Route Tour Sequencing (Nearest-Neighbor TSP)', status: 'PENDING', message: '', runtimeMs: 0 },
            { step: 7, name: 'Final Dispatch Manifest Generation', status: 'PENDING', message: '', runtimeMs: 0 }
        ];

        const result = {
            success: false,
            haltedAtStep: null,
            errorMessage: null,
            validationErrors: [],
            totalExecutionTimeMs: 0,
            stages: stages,
            stage1_validation: null,
            stage2_sorting: null,
            stage3_knapsack: null,
            stage4_locations: null,
            stage5_dijkstra: null,
            stage6_tsp: null,
            stage7_manifest: null
        };

        const markStage = (stepIndex, status, message, stepStart) => {
            const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            stages[stepIndex].status = status;
            stages[stepIndex].message = message;
            stages[stepIndex].runtimeMs = Math.max(0.001, Math.round((now - stepStart) * 1000) / 1000);
        };

        // -------------------------------------------------------------
        // STAGE 1: Load and Validate Parcels
        // -------------------------------------------------------------
        let sStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

        if (!Array.isArray(parcels)) {
            result.haltedAtStep = 1;
            result.errorMessage = 'Parcel dataset must be a valid array.';
            markStage(0, 'FAILED', result.errorMessage, sStart);
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        if (parcels.length === 0) {
            markStage(0, 'WARNING', 'Empty parcel dataset provided. 0 parcels to schedule.', sStart);
            result.stage1_validation = { inputCount: 0, validParcels: [], invalidParcels: [] };
            result.success = true;
            result.stage7_manifest = createEmptyManifest(depot, vehicleCapacity, 'Empty dataset provided.');
            markStage(1, 'SKIPPED', 'No parcels to sort', sStart);
            markStage(2, 'SKIPPED', 'No parcels to pack', sStart);
            markStage(3, 'SKIPPED', 'No destinations', sStart);
            markStage(4, 'SKIPPED', 'No road paths needed', sStart);
            markStage(5, 'SKIPPED', 'Vehicle remains parked at Depot', sStart);
            markStage(6, 'SUCCESS', 'Stationary depot manifest generated.', sStart);
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        const validParcels = [];
        const invalidParcels = [];
        const seenIds = new Set();

        for (let i = 0; i < parcels.length; i++) {
            const raw = parcels[i];
            const valResult = CourierParcel.validateParcel(raw, validParcels, null);
            if (!valResult.isValid) {
                invalidParcels.push({ parcel: raw, errors: valResult.errors });
            } else {
                validParcels.push(valResult.cleanParcel);
                seenIds.add(valResult.cleanParcel.parcel_id);
            }
        }

        if (invalidParcels.length > 0) {
            result.haltedAtStep = 1;
            result.validationErrors = invalidParcels.map(item => {
                const pid = (item.parcel && (item.parcel.parcel_id || item.parcel.id)) || 'Unknown';
                return `Parcel ${pid}: ${item.errors.join('; ')}`;
            });
            result.errorMessage = `Parcel validation failed for ${invalidParcels.length} item(s).`;
            markStage(0, 'FAILED', result.errorMessage, sStart);
            result.stage1_validation = { inputCount: parcels.length, validParcels, invalidParcels };
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        // Validate vehicle capacity
        if (isNaN(vehicleCapacity) || vehicleCapacity < 0) {
            result.haltedAtStep = 1;
            result.errorMessage = 'Vehicle capacity must be a valid non-negative number.';
            result.validationErrors = [result.errorMessage];
            markStage(0, 'FAILED', result.errorMessage, sStart);
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        markStage(0, 'SUCCESS', `Successfully validated ${validParcels.length} parcels. Zero schema errors.`, sStart);
        result.stage1_validation = {
            inputCount: parcels.length,
            validParcels: validParcels,
            invalidParcels: []
        };

        // -------------------------------------------------------------
        // STAGE 2: Sort Parcels (Merge Sort)
        // -------------------------------------------------------------
        sStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const sortResult = CourierSorting.mergeSortParcels(validParcels, sortCriteria);
        markStage(1, 'SUCCESS', `Parcels sorted by ${sortCriteria} (${sortResult.comparisons} comparisons, O(n log n)). Note: Sorting determines display order and is logically independent of knapsack optimization.`, sStart);
        result.stage2_sorting = {
            criteria: sortCriteria,
            sortedParcels: sortResult.sortedParcels,
            comparisons: sortResult.comparisons,
            note: 'Sorting determines displayed processing order but does not replace or constrain 0/1 Knapsack optimization.'
        };

        // -------------------------------------------------------------
        // STAGE 3: Optimize Parcel Selection (0/1 Knapsack DP)
        // -------------------------------------------------------------
        sStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
        const knapsackResult = CourierKnapsack.knapsack01DP(validParcels, vehicleCapacity);
        const selectedParcels = knapsackResult.selectedParcels;
        const unselectedParcels = knapsackResult.unselectedParcels;

        markStage(2, 'SUCCESS', `Optimal payload chosen: ${selectedParcels.length} selected, ${unselectedParcels.length} excluded. Total Value: ₹${knapsackResult.totalValue.toLocaleString()}, Load: ${knapsackResult.totalWeight}/${vehicleCapacity} kg (${knapsackResult.utilizationPercent}% utilization).`, sStart);
        result.stage3_knapsack = knapsackResult;

        if (selectedParcels.length === 0) {
            // Vehicle capacity 0 or all parcels too heavy
            markStage(3, 'SKIPPED', 'No parcels selected for vehicle loading. Zero delivery destinations required.', sStart);
            markStage(4, 'SKIPPED', 'No road paths needed.', sStart);
            markStage(5, 'SKIPPED', 'Vehicle remains parked at Depot.', sStart);
            markStage(6, 'SUCCESS', 'Stationary manifest generated. Courier vehicle parked at Depot.', sStart);
            result.success = true;
            result.stage7_manifest = createEmptyManifest(depot, vehicleCapacity, 'Zero parcels loaded into vehicle (capacity constraint or zero value items). Vehicle remains parked at Depot.');
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        // -------------------------------------------------------------
        // STAGE 4: Determine Delivery Locations & Validate Against Graph
        // -------------------------------------------------------------
        sStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

        // Validate graph structure first
        const graphVal = CourierGraph.validateGraph(graph);
        if (!graphVal.isValid) {
            result.haltedAtStep = 4;
            result.errorMessage = `Delivery graph error: ${graphVal.errors.join('; ')}`;
            markStage(3, 'FAILED', result.errorMessage, sStart);
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        const validGraphNodes = new Set(graph.nodes.map(n => typeof n === 'object' && n.id ? n.id : n));
        const uniqueLocations = [];
        const seenLocations = new Set();
        const stopToParcels = {};

        for (let i = 0; i < selectedParcels.length; i++) {
            const p = selectedParcels[i];
            const loc = (p.delivery_location || p.destination || '').trim();

            if (!loc) {
                result.haltedAtStep = 4;
                result.errorMessage = `Selected parcel ${p.id || p.parcel_id} is missing a delivery location.`;
                markStage(3, 'FAILED', result.errorMessage, sStart);
                result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
                return result;
            }

            if (!validGraphNodes.has(loc)) {
                result.haltedAtStep = 4;
                result.errorMessage = `Parcel ${p.id || p.parcel_id} specifies unknown delivery destination '${loc}'. Node does not exist in graph network.`;
                markStage(3, 'FAILED', result.errorMessage, sStart);
                result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
                return result;
            }

            if (!seenLocations.has(loc)) {
                seenLocations.add(loc);
                uniqueLocations.push(loc);
                stopToParcels[loc] = [];
            }
            stopToParcels[loc].push(p);
        }

        markStage(3, 'SUCCESS', `Extracted ${uniqueLocations.length} unique delivery stops from ${selectedParcels.length} selected parcels: [${uniqueLocations.join(', ')}]. Deduplication verified.`, sStart);
        result.stage4_locations = {
            selectedParcelsCount: selectedParcels.length,
            uniqueLocations: uniqueLocations,
            stopToParcels: stopToParcels
        };

        // -------------------------------------------------------------
        // STAGE 5: Calculate Shortest Paths (Dijkstra)
        // -------------------------------------------------------------
        sStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

        // Run Dijkstra from depot to verify all stops are reachable
        const depotDijkstra = CourierGraph.dijkstraShortestPath(graph, depot);
        const unreachableStops = uniqueLocations.filter(loc => depotDijkstra.distances[loc] === Infinity);

        if (unreachableStops.length > 0) {
            result.haltedAtStep = 5;
            result.errorMessage = `Destination(s) unreachable from ${depot}: [${unreachableStops.join(', ')}]. Graph is disconnected.`;
            markStage(4, 'FAILED', result.errorMessage, sStart);
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        // Compute all-pairs shortest paths among {depot} U {uniqueLocations}
        const relevantNodes = [depot, ...uniqueLocations.filter(loc => loc !== depot)];
        const allPairs = CourierGraph.computeAllPairs(graph, relevantNodes);

        markStage(4, 'SUCCESS', `Pairwise shortest paths computed via Dijkstra Min-Heap priority queue (O((V + E) log V)). All ${uniqueLocations.length} delivery stops verified reachable from ${depot}.`, sStart);
        result.stage5_dijkstra = {
            depotDistances: depotDijkstra.distances,
            depotPaths: depotDijkstra.paths,
            pairwiseDistances: allPairs.distances,
            pairwisePaths: allPairs.paths
        };

        // -------------------------------------------------------------
        // STAGE 6: Generate Delivery Route (Nearest-Neighbor TSP Heuristic)
        // -------------------------------------------------------------
        sStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

        let tspResult;
        try {
            tspResult = CourierGraph.nearestNeighborTSP(graph, depot, uniqueLocations);
        } catch (err) {
            result.haltedAtStep = 6;
            result.errorMessage = `Route construction failed: ${err.message}`;
            markStage(5, 'FAILED', result.errorMessage, sStart);
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        if (!tspResult || !tspResult.success) {
            result.haltedAtStep = 6;
            result.errorMessage = (tspResult && tspResult.error) || 'Nearest Neighbor TSP route construction failed.';
            markStage(5, 'FAILED', result.errorMessage, sStart);
            result.totalExecutionTimeMs = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime;
            return result;
        }

        const tspDist = (tspResult.totalDistance !== undefined) ? tspResult.totalDistance : (tspResult.totalDistanceKm || 0);
        markStage(5, 'SUCCESS', `Planned closed delivery tour visiting ${tspResult.deliveryStopsCount || tspResult.stopsCount} stops: ${tspResult.tour.join(' → ')}. Total estimated travel: ${Number(tspDist).toFixed(1)} km. Note: Nearest-Neighbor is a heuristic approximation.`, sStart);
        result.stage6_tsp = tspResult;

        // -------------------------------------------------------------
        // STAGE 7: Display the Final Courier Plan Manifest
        // -------------------------------------------------------------
        sStart = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();

        // Build turn-by-turn dispatch itinerary
        const dispatchItinerary = [];
        let cumDist = 0;

        for (let i = 0; i < tspResult.legs.length; i++) {
            const leg = tspResult.legs[i];
            cumDist += leg.distance;
            const parcelsDropped = (leg.to !== depot && stopToParcels[leg.to])
                ? stopToParcels[leg.to]
                : [];

            dispatchItinerary.push({
                legIndex: i + 1,
                from: leg.from,
                to: leg.to,
                legDistance: leg.distance,
                roadPath: leg.path,
                roadNames: leg.path,
                cumulativeDistance: Math.round(cumDist * 10) / 10,
                cumulativeDistanceKm: Math.round(cumDist * 10) / 10,
                isDepotReturn: (leg.to === depot && i === tspResult.legs.length - 1),
                deliveredParcels: parcelsDropped.map(p => ({
                    id: p.id || p.parcel_id,
                    weight: p.weight,
                    value: p.value,
                    deadline: p.deadline,
                    priority: p.priority
                })),
                parcelsDelivered: parcelsDropped.map(p => ({
                    id: p.id || p.parcel_id,
                    weight: p.weight,
                    value: p.value,
                    deadline: p.deadline,
                    priority: p.priority
                }))
            });
        }

        const finalManifest = {
            depot: depot,
            inputParcelsCount: parcels.length,
            validParcelsCount: validParcels.length,
            selectedParcelsCount: selectedParcels.length,
            unselectedParcelsCount: unselectedParcels.length,
            selectedParcels: selectedParcels,
            unselectedParcels: unselectedParcels,
            totalSelectedWeight: knapsackResult.totalWeight,
            totalSelectedValue: knapsackResult.totalValue,
            vehicleCapacity: vehicleCapacity,
            remainingCapacity: knapsackResult.remainingCapacity,
            capacityUtilizationPercent: knapsackResult.utilizationPercent,
            uniqueDeliveryStopsCount: uniqueLocations.length,
            uniqueDeliveryStops: uniqueLocations,
            deliverySequence: tspResult.tour,
            totalRouteDistanceKm: tspResult.totalDistance,
            isClosedLoop: tspResult.isClosedLoop,
            itinerary: dispatchItinerary,
            algorithmsUsed: [
                'Divide-and-Conquer Merge Sort (O(n log n))',
                '0/1 Knapsack Dynamic Programming (O(n · W))',
                'Dijkstra Priority Queue Shortest Path (O((V + E) log V))',
                'Nearest-Neighbor TSP Greedy Heuristic (O(K · (V + E) log V + K²))'
            ],
            notes: [
                'Merge Sort prioritized parcels for SLA visibility without biasing 0/1 Knapsack global value maximization.',
                '0/1 Knapsack selected discrete high-value parcel subset strictly respecting vehicle payload limit.',
                'Dijkstra computed exact shortest paths on the planar road network without fabricating missing edges.',
                'Nearest-Neighbor heuristic formed a practical closed-loop delivery tour; approximation ratio is polynomial.'
            ]
        };

        markStage(6, 'SUCCESS', `Final dispatch manifest generated with ${dispatchItinerary.length} driving legs and complete chain of custody.`, sStart);
        result.stage7_manifest = finalManifest;
        result.success = true;
        result.totalExecutionTimeMs = Math.round((((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - startTime) * 100) / 100;

        return result;
    }

    /**
     * Helper to create a stationary manifest when no parcels are loaded.
     */
    function createEmptyManifest(depot, capacity, reason) {
        return {
            depot: depot,
            inputParcelsCount: 0,
            validParcelsCount: 0,
            selectedParcelsCount: 0,
            unselectedParcelsCount: 0,
            totalSelectedWeight: 0,
            totalSelectedValue: 0,
            vehicleCapacity: capacity,
            remainingCapacity: capacity,
            capacityUtilizationPercent: 0,
            uniqueDeliveryStopsCount: 0,
            uniqueDeliveryStops: [],
            deliverySequence: [depot],
            totalRouteDistanceKm: 0,
            isClosedLoop: true,
            itinerary: [],
            algorithmsUsed: [
                'Validation Engine',
                'Stationary Depot Return Handler'
            ],
            notes: [reason]
        };
    }

    return {
        runCompleteCourierPipeline: runCompleteCourierPipeline
    };
}));
