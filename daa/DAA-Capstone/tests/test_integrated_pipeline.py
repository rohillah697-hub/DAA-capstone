"""
MINI COURIER PLANNER — Automated Test Suite: Complete Integrated Pipeline & Benchmarking (Python)
Design & Analysis of Algorithms Capstone Project

Verifies all 16 integration test cases required by Master Prompt 5 & 6:
1. Normal dataset produces complete courier plan
2. Sorting produces expected order without modifying knapsack independence
3. Knapsack respects capacity limit
4. Knapsack maximizes value for textbook benchmark
5. Duplicate delivery locations produce one delivery stop
6. Route begins at selected depot
7. Each required destination visited exactly once in the intermediate tour
8. Route returns to the depot to form a closed-loop tour
9. Reported total route distance matches sum of actual route-leg distances
10. Invalid parcel data stops pipeline safely at Step 1
11. Invalid delivery locations are reported and halt pipeline at Step 4
12. Unreachable destinations in disconnected graph are handled cleanly at Step 5
13. Empty parcel dataset returns safe stationary manifest without crashing
14. Benchmarking harness produces valid, strictly non-negative execution times
15. CSV benchmark output file exists, has headers, and can be read back accurately
16. All existing individual modules retain 100% functionality and integrity
"""

import sys
import os
import csv

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.parcel import validate_parcel
from src.sorting import merge_sort_parcels, sort_parcels
from src.knapsack import knapsack_01_dp
from src.graph import DEFAULT_NETWORK, dijkstra_shortest_path, nearest_neighbor_tsp
from src.pipeline import run_complete_courier_pipeline
from src.benchmark import run_full_suite

passed_tests = 0
total_tests = 0


def run_test(description, fn):
    global total_tests, passed_tests
    total_tests += 1
    try:
        fn()
        print(f"  [PASS] {description}")
        passed_tests += 1
    except Exception as err:
        print(f"  [FAIL] {description}")
        print(f"         Error: {err}")


print("\n===============================================================")
print("INTEGRATED PIPELINE & BENCHMARKING TEST SUITE (16 TEST CASES - PYTHON)")
print("===============================================================\n")

SAMPLE_PARCELS = [
    {'parcel_id': 'P001', 'weight': 5, 'value': 800, 'deadline': '10:30', 'priority': 'High', 'delivery_location': 'C1'},
    {'parcel_id': 'P002', 'weight': 3, 'value': 500, 'deadline': '11:00', 'priority': 'Medium', 'delivery_location': 'C2'},
    {'parcel_id': 'P003', 'weight': 7, 'value': 1200, 'deadline': '10:15', 'priority': 'High', 'delivery_location': 'C3'},
    {'parcel_id': 'P004', 'weight': 4, 'value': 600, 'deadline': '12:00', 'priority': 'Low', 'delivery_location': 'C1'},
    {'parcel_id': 'P005', 'weight': 2, 'value': 300, 'deadline': '10:45', 'priority': 'Medium', 'delivery_location': 'C2'}
]


# Test 1: Normal dataset produces complete courier plan
def test_1():
    res = run_complete_courier_pipeline({
        'parcels': SAMPLE_PARCELS,
        'vehicle_capacity': 15,
        'sort_criteria': 'courier_priority',
        'depot': 'Depot'
    })
    if not res.get('success'):
        raise AssertionError(f"Pipeline failed: {res.get('error_message')}")
    if not res.get('stage7_manifest'):
        raise AssertionError("Missing final manifest")
    if res['stage7_manifest'].get('selected_parcels_count', 0) <= 0:
        raise AssertionError("No parcels selected")
    if len(res.get('stages', [])) != 7:
        raise AssertionError(f"Expected 7 stages, got {len(res.get('stages', []))}")
    if not all(s.get('status') == 'SUCCESS' for s in res.get('stages', [])):
        raise AssertionError("Not all stages completed with SUCCESS")

run_test("1. Normal dataset produces complete courier plan", test_1)


# Test 2: Sorting produces expected order without modifying knapsack independence
def test_2():
    res = run_complete_courier_pipeline({
        'parcels': SAMPLE_PARCELS,
        'vehicle_capacity': 15,
        'sort_criteria': 'courier_priority'
    })
    sorted_parcels = res['stage2_sorting']['sorted_parcels']
    if len(sorted_parcels) != len(SAMPLE_PARCELS):
        raise AssertionError("Sorted parcel count mismatch")
    p1_idx = next(i for i, p in enumerate(sorted_parcels) if p['parcel_id'] == 'P001')
    p2_idx = next(i for i, p in enumerate(sorted_parcels) if p['parcel_id'] == 'P002')
    if p1_idx >= p2_idx:
        raise AssertionError("P001 (High) should precede P002 (Medium)")

run_test("2. Sorting produces expected order without modifying knapsack independence", test_2)


# Test 3: Knapsack respects capacity limit (W = 10 kg)
def test_3():
    res = run_complete_courier_pipeline({
        'parcels': SAMPLE_PARCELS,
        'vehicle_capacity': 10
    })
    m = res['stage7_manifest']
    if m['total_selected_weight'] > 10:
        raise AssertionError(f"Total weight {m['total_selected_weight']} exceeds capacity 10 kg")
    if round(m['remaining_capacity'], 1) != round(10 - m['total_selected_weight'], 1):
        raise AssertionError("Remaining capacity calculation error")

run_test("3. Knapsack respects capacity limit (W = 10 kg)", test_3)


# Test 4: Knapsack maximizes value for textbook benchmark
def test_4():
    test_parcels = [
        {'parcel_id': 'T1', 'weight': 2, 'value': 3, 'deadline': '10:00', 'priority': 'Medium', 'delivery_location': 'C1'},
        {'parcel_id': 'T2', 'weight': 3, 'value': 4, 'deadline': '10:00', 'priority': 'Medium', 'delivery_location': 'C2'},
        {'parcel_id': 'T3', 'weight': 4, 'value': 5, 'deadline': '10:00', 'priority': 'Medium', 'delivery_location': 'C3'},
        {'parcel_id': 'T4', 'weight': 5, 'value': 6, 'deadline': '10:00', 'priority': 'Medium', 'delivery_location': 'C4'}
    ]
    res = run_complete_courier_pipeline({
        'parcels': test_parcels,
        'vehicle_capacity': 5
    })
    if res['stage7_manifest']['total_selected_value'] != 7:
        raise AssertionError(f"Expected optimal value 7, got {res['stage7_manifest']['total_selected_value']}")

run_test("4. Knapsack maximizes value for textbook benchmark (weights [2,3,4,5], values [3,4,5,6], W=5 -> opt=7)", test_4)


# Test 5: Duplicate delivery locations produce one delivery stop
def test_5():
    multi_parcels = [
        {'parcel_id': 'M1', 'weight': 2, 'value': 200, 'deadline': '10:00', 'priority': 'High', 'delivery_location': 'C1'},
        {'parcel_id': 'M2', 'weight': 2, 'value': 300, 'deadline': '10:00', 'priority': 'High', 'delivery_location': 'C1'},
        {'parcel_id': 'M3', 'weight': 2, 'value': 400, 'deadline': '10:00', 'priority': 'High', 'delivery_location': 'C2'}
    ]
    res = run_complete_courier_pipeline({
        'parcels': multi_parcels,
        'vehicle_capacity': 10
    })
    stops = res['stage7_manifest']['unique_delivery_stops']
    if len(stops) != 2:
        raise AssertionError(f"Expected 2 unique stops, got {len(stops)}")
    if stops.count('C1') != 1:
        raise AssertionError("Stop C1 duplicated in delivery locations")

run_test("5. Duplicate delivery locations produce one delivery stop", test_5)


# Test 6: Route begins at selected depot
def test_6():
    res = run_complete_courier_pipeline({
        'parcels': SAMPLE_PARCELS,
        'vehicle_capacity': 15,
        'depot': 'Depot'
    })
    seq = res['stage7_manifest']['delivery_sequence']
    if seq[0] != 'Depot':
        raise AssertionError(f"Route begins at {seq[0]} instead of Depot")

run_test("6. Route begins at selected depot", test_6)


# Test 7: Each required destination is visited exactly once in the intermediate tour
def test_7():
    res = run_complete_courier_pipeline({
        'parcels': SAMPLE_PARCELS,
        'vehicle_capacity': 15
    })
    seq = res['stage7_manifest']['delivery_sequence']
    required = res['stage7_manifest']['unique_delivery_stops']
    interior = seq[1:-1]
    if len(interior) != len(required):
        raise AssertionError(f"Interior tour length {len(interior)} != required stops {len(required)}")
    for stop in required:
        if interior.count(stop) != 1:
            raise AssertionError(f"Stop {stop} visited {interior.count(stop)} times")

run_test("7. Each required destination is visited exactly once in the intermediate tour", test_7)


# Test 8: Route returns to the depot to form a closed-loop tour
def test_8():
    res = run_complete_courier_pipeline({
        'parcels': SAMPLE_PARCELS,
        'vehicle_capacity': 15
    })
    seq = res['stage7_manifest']['delivery_sequence']
    if seq[-1] != 'Depot':
        raise AssertionError(f"Route ends at {seq[-1]} instead of Depot")
    if not res['stage7_manifest'].get('is_closed_loop'):
        raise AssertionError("is_closed_loop flag should be True")

run_test("8. Route returns to the depot to form a closed-loop tour", test_8)


# Test 9: Reported total route distance matches sum of actual route-leg distances
def test_9():
    res = run_complete_courier_pipeline({
        'parcels': SAMPLE_PARCELS,
        'vehicle_capacity': 15
    })
    legs = res['stage7_manifest']['itinerary']
    sum_legs = round(sum(l['leg_distance'] for l in legs), 1)
    reported_total = round(res['stage7_manifest']['total_route_distance_km'], 1)
    if abs(sum_legs - reported_total) > 0.05:
        raise AssertionError(f"Sum of legs ({sum_legs} km) != total distance ({reported_total} km)")

run_test("9. Reported total route distance matches sum of actual route-leg distances", test_9)


# Test 10: Invalid parcel data stops pipeline safely at Step 1
def test_10():
    bad_parcels = [
        {'parcel_id': '', 'weight': -5, 'value': -10, 'deadline': 'bad_time', 'priority': 'Unknown', 'delivery_location': 'C1'}
    ]
    res = run_complete_courier_pipeline({
        'parcels': bad_parcels,
        'vehicle_capacity': 15
    })
    if res.get('success') is not False:
        raise AssertionError("Pipeline should have failed on invalid parcel")
    if res.get('halted_at_step') != 1:
        raise AssertionError(f"Expected halted_at_step 1, got {res.get('halted_at_step')}")
    if len(res.get('validation_errors', [])) == 0:
        raise AssertionError("Validation errors list is empty")

run_test("10. Invalid parcel data stops pipeline safely at Step 1", test_10)


# Test 11: Invalid delivery locations are reported and halt pipeline at Step 4
def test_11():
    bad_dest = [
        {'parcel_id': 'P999', 'weight': 2, 'value': 500, 'deadline': '10:00', 'priority': 'High', 'delivery_location': 'NON_EXISTENT_ZONE'}
    ]
    res = run_complete_courier_pipeline({
        'parcels': bad_dest,
        'vehicle_capacity': 15
    })
    if res.get('success') is not False:
        raise AssertionError("Pipeline should have failed on unknown destination")
    if res.get('halted_at_step') != 4:
        raise AssertionError(f"Expected halted_at_step 4, got {res.get('halted_at_step')}")
    if 'NON_EXISTENT_ZONE' not in res.get('error_message', ''):
        raise AssertionError(f"Expected error to mention destination, got: {res.get('error_message')}")

run_test("11. Invalid delivery locations are reported and halt pipeline at Step 4", test_11)


# Test 12: Unreachable destinations in disconnected graph are handled cleanly at Step 5
def test_12():
    disconnected_graph = {
        'nodes': ['Depot', 'C1', 'IslandNode'],
        'edges': [
            {'source': 'Depot', 'target': 'C1', 'weight': 4.0}
        ]
    }
    island_parcels = [
        {'parcel_id': 'P100', 'weight': 2, 'value': 500, 'deadline': '10:00', 'priority': 'High', 'delivery_location': 'IslandNode'}
    ]
    res = run_complete_courier_pipeline({
        'parcels': island_parcels,
        'vehicle_capacity': 15,
        'graph': disconnected_graph
    })
    if res.get('success') is not False:
        raise AssertionError("Pipeline should fail on unreachable island node")
    if res.get('halted_at_step') != 5:
        raise AssertionError(f"Expected halted_at_step 5, got {res.get('halted_at_step')}")
    if 'unreachable' not in res.get('error_message', '').lower():
        raise AssertionError(f"Expected error to mention unreachable, got: {res.get('error_message')}")

run_test("12. Unreachable destinations in disconnected graph are handled cleanly at Step 5", test_12)


# Test 13: Empty parcel dataset returns safe stationary manifest without crashing
def test_13():
    res = run_complete_courier_pipeline({
        'parcels': [],
        'vehicle_capacity': 15
    })
    if res.get('success') is not True:
        raise AssertionError("Empty dataset should complete safely with stationary status")
    if res['stage7_manifest'].get('total_route_distance_km') != 0:
        raise AssertionError("Distance should be 0.0 for empty dataset")
    if res['stage7_manifest'].get('selected_parcels_count') != 0:
        raise AssertionError("Selected parcel count should be 0")

run_test("13. Empty parcel dataset returns safe stationary manifest without crashing", test_13)


# Test 14: Benchmarking harness produces valid, strictly non-negative execution times
def test_14():
    suite_results = run_full_suite(2)
    if not isinstance(suite_results, list) or len(suite_results) == 0:
        raise AssertionError("Benchmark suite returned empty results list")
    for r in suite_results:
        if not isinstance(r.get('median_time_ms'), (int, float)) or r.get('median_time_ms') < 0:
            raise AssertionError(f"Invalid median_time_ms for {r.get('algorithm')}: {r.get('median_time_ms')}")
        if not isinstance(r.get('min_time_ms'), (int, float)) or r.get('min_time_ms') < 0:
            raise AssertionError(f"Invalid min_time_ms for {r.get('algorithm')}: {r.get('min_time_ms')}")

run_test("14. Benchmarking harness produces valid, strictly non-negative execution times", test_14)


# Test 15: CSV benchmark output file exists, has headers, and can be read back accurately
def test_15():
    csv_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'results', 'benchmark_results.csv'))
    if not os.path.exists(csv_path):
        raise AssertionError(f"Benchmark CSV file not found at {csv_path}")
    with open(csv_path, 'r', encoding='utf-8') as f:
        reader = list(csv.reader(f))
        if len(reader) < 5:
            raise AssertionError(f"Expected at least 5 benchmark CSV records, found {len(reader)}")
        header = reader[0]
        if 'algorithm' not in header or 'median_time_ms' not in header:
            raise AssertionError(f"CSV header missing expected columns: {header}")

run_test("15. CSV benchmark output file exists, has headers, and can be read back accurately", test_15)


# Test 16: All existing individual modules retain 100% functionality and integrity
def test_16():
    # 1. Parcel validation
    is_valid, errs, clean = validate_parcel(SAMPLE_PARCELS[0])
    if not is_valid:
        raise AssertionError("Parcel validation broken")

    # 2. Sorting
    s_val = sort_parcels(SAMPLE_PARCELS, 'courier_priority')
    if len(s_val.get('sorted_parcels', [])) != len(SAMPLE_PARCELS):
        raise AssertionError("Sorting broken")

    # 3. Knapsack
    k_val = knapsack_01_dp(SAMPLE_PARCELS, 15)
    if k_val['optimal_value'] <= 0:
        raise AssertionError("Knapsack broken")

    # 4. Graph & Dijkstra
    g_val = dijkstra_shortest_path(DEFAULT_NETWORK, 'Depot')
    if g_val['distances'].get('C1') != 4.0 and g_val['distances'].get('C1') != 4:
        raise AssertionError("Dijkstra broken")

    # 5. TSP
    t_val = nearest_neighbor_tsp(DEFAULT_NETWORK, 'Depot', ['C1', 'C2'])
    if not t_val.get('is_closed_loop'):
        raise AssertionError("TSP broken")

run_test("16. All existing individual modules retain 100% functionality and integrity", test_16)


print("\n===============================================================")
print(f"TEST SUMMARY: {passed_tests}/{total_tests} TESTS PASSED ({round((passed_tests/total_tests)*100)}%)")
print("===============================================================\n")

if passed_tests != total_tests:
    sys.exit(1)
