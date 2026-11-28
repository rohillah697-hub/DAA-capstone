"""
MINI COURIER PLANNER — Complete Integrated Courier-Planning Pipeline (Python Parity)
Design & Analysis of Algorithms Capstone Project

7-Stage End-to-End Pipeline:
Stage 1: Parcel Ingestion & Schema Validation
Stage 2: Merge Sort Priority & SLA Ordering (O(n log n))
Stage 3: 0/1 Knapsack Dynamic Programming Payload Optimization (O(n · W))
Stage 4: Destination Extraction, Deduplication & Graph Node Verification
Stage 5: Dijkstra Single-Source Shortest Paths & Pairwise Road Distances (O((V + E) log V))
Stage 6: Nearest-Neighbor TSP Closed-Loop Route Approximation (O(K · (V + E) log V + K²))
Stage 7: Final Courier Dispatch Manifest Generation & Multi-Stage Status Packaging
"""

import os
import sys
import time
from typing import List, Dict, Any, Optional

_project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_src_dir = os.path.dirname(os.path.abspath(__file__))
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)
if _src_dir not in sys.path:
    sys.path.insert(0, _src_dir)

try:
    from src.parcel import validate_parcel
    from src.sorting import merge_sort_parcels
    from src.knapsack import knapsack_01_dp
    from src.graph import (
        validate_graph,
        dijkstra_shortest_path,
        compute_all_pairs,
        nearest_neighbor_tsp,
        DEFAULT_NETWORK
    )
except ImportError:
    from parcel import validate_parcel
    from sorting import merge_sort_parcels
    from knapsack import knapsack_01_dp
    from graph import (
        validate_graph,
        dijkstra_shortest_path,
        compute_all_pairs,
        nearest_neighbor_tsp,
        DEFAULT_NETWORK
    )


def run_complete_courier_pipeline(
    parcels_or_config: Any = None,
    vehicle_capacity: float = 15.0,
    sort_criteria: str = 'courier_priority',
    graph: Optional[Dict[str, Any]] = None,
    depot: str = 'Depot',
    **kwargs
) -> Dict[str, Any]:
    """
    Executes the complete 7-stage courier planning pipeline safely and deterministically.
    Supports either a single configuration dictionary or individual arguments.
    """
    start_time = time.perf_counter()

    if isinstance(parcels_or_config, dict) and 'parcels' in parcels_or_config:
        config = parcels_or_config
        parcels = config.get('parcels')
        vehicle_capacity = float(config.get('vehicle_capacity', config.get('vehicleCapacity', vehicle_capacity)))
        sort_criteria = config.get('sort_criteria', config.get('sortCriteria', sort_criteria))
        graph = config.get('graph', graph)
        depot = config.get('depot', depot)
    else:
        parcels = parcels_or_config

    if graph is None:
        graph = DEFAULT_NETWORK

    stages = [
        {'step': 1, 'name': 'Parcel Ingestion & Validation', 'status': 'PENDING', 'message': '', 'runtime_ms': 0.0},
        {'step': 2, 'name': 'SLA Prioritization (Merge Sort)', 'status': 'PENDING', 'message': '', 'runtime_ms': 0.0},
        {'step': 3, 'name': 'Payload Optimization (0/1 Knapsack)', 'status': 'PENDING', 'message': '', 'runtime_ms': 0.0},
        {'step': 4, 'name': 'Delivery Location Deduplication', 'status': 'PENDING', 'message': '', 'runtime_ms': 0.0},
        {'step': 5, 'name': 'Shortest Road Paths (Dijkstra)', 'status': 'PENDING', 'message': '', 'runtime_ms': 0.0},
        {'step': 6, 'name': 'Route Tour Sequencing (Nearest-Neighbor TSP)', 'status': 'PENDING', 'message': '', 'runtime_ms': 0.0},
        {'step': 7, 'name': 'Final Dispatch Manifest Generation', 'status': 'PENDING', 'message': '', 'runtime_ms': 0.0}
    ]

    result: Dict[str, Any] = {
        'success': False,
        'halted_at_step': None,
        'error_message': None,
        'validation_errors': [],
        'total_execution_time_ms': 0.0,
        'stages': stages,
        'stage1_validation': None,
        'stage2_sorting': None,
        'stage3_knapsack': None,
        'stage4_locations': None,
        'stage5_dijkstra': None,
        'stage6_tsp': None,
        'stage7_manifest': None
    }

    def mark_stage(idx: int, status: str, message: str, step_start: float):
        stages[idx]['status'] = status
        stages[idx]['message'] = message
        stages[idx]['runtime_ms'] = round((time.perf_counter() - step_start) * 1000, 3)

    # -------------------------------------------------------------
    # STAGE 1: Load and Validate Parcels
    # -------------------------------------------------------------
    s_start = time.perf_counter()

    if not isinstance(parcels, list):
        result['halted_at_step'] = 1
        result['error_message'] = 'Parcel dataset must be a valid list.'
        mark_stage(0, 'FAILED', result['error_message'], s_start)
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    if len(parcels) == 0:
        mark_stage(0, 'WARNING', 'Empty parcel dataset provided. 0 parcels to schedule.', s_start)
        result['stage1_validation'] = {'input_count': 0, 'valid_parcels': [], 'invalid_parcels': []}
        result['success'] = True
        result['stage7_manifest'] = _create_empty_manifest(depot, vehicle_capacity, 'Empty dataset provided.')
        for s in range(1, 6):
            mark_stage(s, 'SKIPPED', 'No parcels available', s_start)
        mark_stage(6, 'SUCCESS', 'Stationary depot manifest generated.', s_start)
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    valid_parcels = []
    invalid_parcels = []

    for raw in parcels:
        is_valid, errs, clean_p = validate_parcel(raw, valid_parcels, current_parcel_id=None)
        if not is_valid:
            invalid_parcels.append({'parcel': raw, 'errors': errs})
        else:
            valid_parcels.append(clean_p)

    if len(invalid_parcels) > 0:
        result['halted_at_step'] = 1
        result['validation_errors'] = [
            f"Parcel {item['parcel'].get('parcel_id') or item['parcel'].get('id', 'Unknown')}: {'; '.join(item['errors'])}"
            for item in invalid_parcels
        ]
        result['error_message'] = f"Parcel validation failed for {len(invalid_parcels)} item(s)."
        mark_stage(0, 'FAILED', result['error_message'], s_start)
        result['stage1_validation'] = {
            'input_count': len(parcels),
            'valid_parcels': valid_parcels,
            'invalid_parcels': invalid_parcels
        }
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    if vehicle_capacity is None or vehicle_capacity < 0:
        result['halted_at_step'] = 1
        result['error_message'] = 'Vehicle capacity must be a non-negative number.'
        result['validation_errors'] = [result['error_message']]
        mark_stage(0, 'FAILED', result['error_message'], s_start)
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    mark_stage(0, 'SUCCESS', f"Successfully validated {len(valid_parcels)} parcels. Zero schema errors.", s_start)
    result['stage1_validation'] = {
        'input_count': len(parcels),
        'valid_parcels': valid_parcels,
        'invalid_parcels': []
    }

    # -------------------------------------------------------------
    # STAGE 2: Sort Parcels (Merge Sort)
    # -------------------------------------------------------------
    s_start = time.perf_counter()
    sorted_list, comps = merge_sort_parcels(valid_parcels, criteria=sort_criteria)
    mark_stage(1, 'SUCCESS', f"Parcels sorted by {sort_criteria} ({comps} comparisons).", s_start)
    result['stage2_sorting'] = {
        'criteria': sort_criteria,
        'sorted_parcels': sorted_list,
        'comparisons': comps,
        'note': 'Sorting determines displayed processing order; Knapsack DP remains mathematically independent.'
    }

    # -------------------------------------------------------------
    # STAGE 3: Optimize Parcel Selection (0/1 Knapsack DP)
    # -------------------------------------------------------------
    s_start = time.perf_counter()
    knap_res = knapsack_01_dp(valid_parcels, vehicle_capacity)
    selected_parcels = knap_res['selected_parcels']
    unselected_parcels = knap_res['unselected_parcels']

    mark_stage(2, 'SUCCESS', f"Optimal payload: {len(selected_parcels)} selected, value ₹{knap_res['total_value']}, load {knap_res['total_weight']}/{vehicle_capacity} kg.", s_start)
    result['stage3_knapsack'] = knap_res

    if len(selected_parcels) == 0:
        for s in range(3, 6):
            mark_stage(s, 'SKIPPED', 'No parcels selected for vehicle loading.', s_start)
        mark_stage(6, 'SUCCESS', 'Stationary manifest generated. Courier vehicle parked at Depot.', s_start)
        result['success'] = True
        result['stage7_manifest'] = _create_empty_manifest(depot, vehicle_capacity, 'Zero parcels loaded into vehicle (capacity constraint or zero value items). Vehicle remains parked at Depot.')
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    # -------------------------------------------------------------
    # STAGE 4: Determine Delivery Locations & Validate Against Graph
    # -------------------------------------------------------------
    s_start = time.perf_counter()
    graph_val = validate_graph(graph)
    if not graph_val['is_valid']:
        result['halted_at_step'] = 4
        result['error_message'] = f"Delivery graph error: {'; '.join(graph_val['errors'])}"
        mark_stage(3, 'FAILED', result['error_message'], s_start)
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    valid_graph_nodes = {n['id'] if isinstance(n, dict) else n for n in graph['nodes']}
    unique_locations = []
    seen_locations = set()
    stop_to_parcels = {}

    for p in selected_parcels:
        loc = (p.get('delivery_location') or p.get('destination') or '').strip()
        if not loc:
            result['halted_at_step'] = 4
            result['error_message'] = f"Selected parcel {p.get('parcel_id') or p.get('id')} is missing a delivery location."
            mark_stage(3, 'FAILED', result['error_message'], s_start)
            result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
            return result

        if loc not in valid_graph_nodes:
            result['halted_at_step'] = 4
            result['error_message'] = f"Parcel {p.get('parcel_id') or p.get('id')} specifies unknown destination '{loc}'. Node does not exist in graph network."
            mark_stage(3, 'FAILED', result['error_message'], s_start)
            result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
            return result

        if loc not in seen_locations:
            seen_locations.add(loc)
            unique_locations.append(loc)
            stop_to_parcels[loc] = []
        stop_to_parcels[loc].append(p)

    mark_stage(3, 'SUCCESS', f"Extracted {len(unique_locations)} unique delivery stops: {unique_locations}. Deduplication verified.", s_start)
    result['stage4_locations'] = {
        'selected_parcels_count': len(selected_parcels),
        'unique_locations': unique_locations,
        'stop_to_parcels': stop_to_parcels
    }

    # -------------------------------------------------------------
    # STAGE 5: Calculate Shortest Paths (Dijkstra)
    # -------------------------------------------------------------
    s_start = time.perf_counter()
    depot_dijkstra = dijkstra_shortest_path(graph, depot)
    unreachable_stops = [loc for loc in unique_locations if depot_dijkstra['distances'].get(loc) == float('inf')]

    if len(unreachable_stops) > 0:
        result['halted_at_step'] = 5
        result['error_message'] = f"Destination(s) unreachable from {depot}: {unreachable_stops}. Graph is disconnected."
        mark_stage(4, 'FAILED', result['error_message'], s_start)
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    relevant_nodes = [depot] + [loc for loc in unique_locations if loc != depot]
    all_pairs = compute_all_pairs(graph, relevant_nodes)

    mark_stage(4, 'SUCCESS', f"Pairwise shortest paths computed via Dijkstra Min-Heap priority queue. All {len(unique_locations)} stops reachable from {depot}.", s_start)
    result['stage5_dijkstra'] = {
        'depot_distances': depot_dijkstra['distances'],
        'depot_paths': depot_dijkstra['paths'],
        'pairwise_distances': all_pairs['distances'],
        'pairwise_paths': all_pairs['paths']
    }

    # -------------------------------------------------------------
    # STAGE 6: Generate Delivery Route (Nearest-Neighbor TSP Heuristic)
    # -------------------------------------------------------------
    s_start = time.perf_counter()
    try:
        tsp_res = nearest_neighbor_tsp(graph, depot, unique_locations)
    except Exception as err:
        result['halted_at_step'] = 6
        result['error_message'] = f"Route construction failed: {str(err)}"
        mark_stage(5, 'FAILED', result['error_message'], s_start)
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    if not tsp_res or not tsp_res.get('success', False):
        result['halted_at_step'] = 6
        result['error_message'] = tsp_res.get('error', 'Nearest Neighbor TSP route construction failed.') if tsp_res else 'Failed'
        mark_stage(5, 'FAILED', result['error_message'], s_start)
        result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)
        return result

    tsp_dist = tsp_res.get('total_distance', tsp_res.get('total_distance_km', 0.0))
    mark_stage(5, 'SUCCESS', f"Planned closed delivery tour visiting {tsp_res.get('delivery_stops_count', tsp_res.get('stops_count', 0))} stops: {' -> '.join(tsp_res['tour'])}. Distance: {tsp_dist:.1f} km.", s_start)
    result['stage6_tsp'] = tsp_res

    # -------------------------------------------------------------
    # STAGE 7: Final Courier Plan Manifest
    # -------------------------------------------------------------
    s_start = time.perf_counter()
    dispatch_itinerary = []
    cum_dist = 0.0

    for i, leg in enumerate(tsp_res['legs']):
        cum_dist += leg['distance']
        dropped = stop_to_parcels.get(leg['to'], []) if leg['to'] != depot else []
        dispatch_itinerary.append({
            'leg_index': i + 1,
            'from': leg['from'],
            'to': leg['to'],
            'leg_distance': leg['distance'],
            'road_path': leg['path'],
            'cumulative_distance': round(cum_dist, 1),
            'is_depot_return': (leg['to'] == depot and i == len(tsp_res['legs']) - 1),
            'delivered_parcels': [
                {
                    'id': p.get('id') or p.get('parcel_id'),
                    'weight': p.get('weight'),
                    'value': p.get('value'),
                    'deadline': p.get('deadline'),
                    'priority': p.get('priority')
                }
                for p in dropped
            ]
        })

    final_manifest = {
        'depot': depot,
        'input_parcels_count': len(parcels),
        'valid_parcels_count': len(valid_parcels),
        'selected_parcels_count': len(selected_parcels),
        'unselected_parcels_count': len(unselected_parcels),
        'selected_parcels': selected_parcels,
        'unselected_parcels': unselected_parcels,
        'selectedParcels': selected_parcels,
        'unselectedParcels': unselected_parcels,
        'total_selected_weight': knap_res['total_weight'],
        'total_selected_value': knap_res['total_value'],
        'vehicle_capacity': vehicle_capacity,
        'remaining_capacity': knap_res['remaining_capacity'],
        'capacity_utilization_percent': knap_res['utilization_percent'],
        'unique_delivery_stops_count': len(unique_locations),
        'unique_delivery_stops': unique_locations,
        'delivery_sequence': tsp_res['tour'],
        'total_route_distance_km': tsp_res['total_distance'],
        'is_closed_loop': tsp_res['is_closed_loop'],
        'itinerary': dispatch_itinerary,
        'algorithms_used': [
            'Divide-and-Conquer Merge Sort (O(n log n))',
            '0/1 Knapsack Dynamic Programming (O(n · W))',
            'Dijkstra Priority Queue Shortest Path (O((V + E) log V))',
            'Nearest-Neighbor TSP Greedy Heuristic (O(K · (V + E) log V + K²))'
        ],
        'notes': [
            'Merge Sort prioritized parcels for SLA visibility without biasing 0/1 Knapsack global value maximization.',
            '0/1 Knapsack selected discrete high-value parcel subset strictly respecting vehicle payload limit.',
            'Dijkstra computed exact shortest paths on the planar road network without fabricating missing edges.',
            'Nearest-Neighbor heuristic formed a practical closed-loop delivery tour; approximation ratio is polynomial.'
        ]
    }

    mark_stage(6, 'SUCCESS', f"Final dispatch manifest generated with {len(dispatch_itinerary)} driving legs.", s_start)
    result['stage7_manifest'] = final_manifest
    result['success'] = True
    result['total_execution_time_ms'] = round((time.perf_counter() - start_time) * 1000, 3)

    return result


def _create_empty_manifest(depot: str, capacity: float, reason: str) -> Dict[str, Any]:
    return {
        'depot': depot,
        'input_parcels_count': 0,
        'valid_parcels_count': 0,
        'selected_parcels_count': 0,
        'unselected_parcels_count': 0,
        'total_selected_weight': 0.0,
        'total_selected_value': 0.0,
        'vehicle_capacity': capacity,
        'remaining_capacity': capacity,
        'capacity_utilization_percent': 0.0,
        'unique_delivery_stops_count': 0,
        'unique_delivery_stops': [],
        'delivery_sequence': [depot],
        'total_route_distance_km': 0.0,
        'is_closed_loop': True,
        'itinerary': [],
        'algorithms_used': ['Validation Engine', 'Stationary Depot Return Handler'],
        'notes': [reason]
    }
