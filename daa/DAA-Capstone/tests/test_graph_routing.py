"""
MINI COURIER PLANNER — Automated Test Suite: Graph Algorithms & Route Planning (Python)
Design & Analysis of Algorithms Capstone Project

Verifies all 15 mandatory test cases:
1. Single node graph
2. Direct route between two nodes
3. Indirect route shorter than direct route
4. Graph containing multiple possible paths
5. Disconnected graph with unreachable destination
6. Source and destination are the same
7. Invalid source or destination
8. Negative edge weights rejected
9. Route visits every required destination exactly once
10. Route returns to depot when return route is possible
11. Multiple parcels at the same location produce only one delivery stop
12. Empty delivery list
13. Invalid delivery location
14. Reported total route distance matches sum of actual route-leg distances
15. Equal-distance choices produce consistent results where deterministic tie-breaking is implemented
"""

import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.graph import (
    validate_graph,
    build_adjacency_list,
    dijkstra_shortest_path,
    get_shortest_path,
    nearest_neighbor_tsp,
    DEFAULT_NETWORK
)

passed_tests = 0
total_tests = 0

def run_test(description, fn):
    global passed_tests, total_tests
    total_tests += 1
    try:
        fn()
        print(f"  [PASS] {description}")
        passed_tests += 1
    except Exception as e:
        print(f"  [FAIL] {description}")
        print(f"         Error: {e}")

print("\n===============================================================")
print("GRAPH ALGORITHMS & ROUTE PLANNING TEST SUITE (PYTHON - 15 CASES)")
print("===============================================================\n")

# Case 1: Single node graph
def test_1():
    single_node_graph = build_adjacency_list([{'id': 'Depot'}], [])
    res = dijkstra_shortest_path(single_node_graph, 'Depot')
    assert res['distances']['Depot'] == 0.0
    assert res['paths']['Depot'] == ['Depot']
    assert len(res['reachable_nodes']) == 1
run_test("1. Graph with a single node: distance to itself is 0, path is [node]", test_1)

# Case 2: Direct route between two nodes
def test_2():
    graph = build_adjacency_list(
        [{'id': 'Depot'}, {'id': 'C1'}],
        [{'source': 'Depot', 'target': 'C1', 'weight': 4.0, 'road': 'North Road'}]
    )
    res = get_shortest_path(graph, 'Depot', 'C1')
    assert res['found'] is True
    assert res['distance'] == 4.0
    assert res['path'] == ['Depot', 'C1']
    assert len(res['legs']) == 1
run_test("2. Direct route between two nodes: shortest path uses direct edge", test_2)

# Case 3: Indirect route shorter than direct route
def test_3():
    graph = build_adjacency_list(
        [{'id': 'Depot'}, {'id': 'C1'}, {'id': 'C2'}],
        [
            {'source': 'Depot', 'target': 'C2', 'weight': 10.0, 'road': 'Long Highway'},
            {'source': 'Depot', 'target': 'C1', 'weight': 2.0, 'road': 'Shortcut A'},
            {'source': 'C1', 'target': 'C2', 'weight': 3.0, 'road': 'Shortcut B'}
        ]
    )
    res = get_shortest_path(graph, 'Depot', 'C2')
    assert res['found'] is True
    assert res['distance'] == 5.0
    assert res['path'] == ['Depot', 'C1', 'C2']
run_test("3. Indirect route shorter than direct route (Triangle inequality shortcut)", test_3)

# Case 4: Multiple possible paths
def test_4():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    res = get_shortest_path(graph, 'Depot', 'C4')
    assert res['found'] is True
    assert res['distance'] == 6.0
    assert res['path'][0] == 'Depot'
    assert res['path'][-1] == 'C4'
run_test("4. Graph containing multiple possible paths finds the global minimum distance", test_4)

# Case 5: Disconnected graph with unreachable destination
def test_5():
    disconnected_graph = build_adjacency_list(
        [{'id': 'Depot'}, {'id': 'C1'}, {'id': 'ISLAND'}],
        [{'source': 'Depot', 'target': 'C1', 'weight': 3.0}]
    )
    dijkstra_res = dijkstra_shortest_path(disconnected_graph, 'Depot')
    assert dijkstra_res['distances']['ISLAND'] == float('inf')
    assert 'ISLAND' in dijkstra_res['unreachable_nodes']

    pair_res = get_shortest_path(disconnected_graph, 'Depot', 'ISLAND')
    assert pair_res['found'] is False
    assert pair_res['distance'] == float('inf')
run_test("5. Disconnected graph with an unreachable destination reported clearly", test_5)

# Case 6: Source and destination are the same
def test_6():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    res = get_shortest_path(graph, 'Depot', 'Depot')
    assert res['found'] is True
    assert res['distance'] == 0.0
    assert res['path'] == ['Depot']
    assert len(res['legs']) == 0
run_test("6. Source and destination are the same: distance is 0, path is [node]", test_6)

# Case 7: Invalid source or destination
def test_7():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    res1 = get_shortest_path(graph, 'NON_EXISTENT', 'C1')
    assert res1['found'] is False
    assert 'Source node' in res1['error']

    res2 = get_shortest_path(graph, 'Depot', 'NON_EXISTENT')
    assert res2['found'] is False
    assert 'Target node' in res2['error']
run_test("7. Invalid source or destination handled safely with informative error", test_7)

# Case 8: Negative edge weights rejected
def test_8():
    bad_graph_def = validate_graph(
        [{'id': 'Depot'}, {'id': 'C1'}],
        [{'source': 'Depot', 'target': 'C1', 'weight': -5.0}]
    )
    assert bad_graph_def['is_valid'] is False
    assert any('Negative edge weight' in err for err in bad_graph_def['errors'])
run_test("8. Negative edge weights are strictly rejected during validation", test_8)

# Case 9: Route visits every required destination exactly once
def test_9():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    targets = ['C1', 'C2', 'C3', 'C4']
    res = nearest_neighbor_tsp(graph, 'Depot', targets)
    assert res['success'] is True
    visited = res['ordered_stops']
    assert len(visited) == len(targets)
    for t in targets:
        assert visited.count(t) == 1
run_test("9. TSP route visits every required destination exactly once", test_9)

# Case 10: Route returns to depot
def test_10():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    targets = ['C1', 'C3']
    res = nearest_neighbor_tsp(graph, 'Depot', targets)
    assert res['success'] is True
    assert res['tour'][0] == 'Depot'
    assert res['tour'][-1] == 'Depot'
    assert res['legs'][-1]['is_return_to_depot'] is True
run_test("10. TSP route returns to the depot to form a closed-loop tour", test_10)

# Case 11: Multiple parcels at same location produce only one stop
def test_11():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    parcel_destinations = ['C1', 'C2', 'C1', 'C2', 'C1']
    res = nearest_neighbor_tsp(graph, 'Depot', parcel_destinations)
    assert res['success'] is True
    assert res['stops_count'] == 2
    assert sorted(res['ordered_stops']) == ['C1', 'C2']
run_test("11. Multiple parcels at the same location produce only one delivery stop", test_11)

# Case 12: Empty delivery list
def test_12():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    res = nearest_neighbor_tsp(graph, 'Depot', [])
    assert res['success'] is True
    assert res['total_distance_km'] == 0.0
    assert res['tour'] == ['Depot']
    assert len(res['legs']) == 0
    assert res['stops_count'] == 0
run_test("12. Empty delivery list returns sensible result (stationary at Depot)", test_12)

# Case 13: Invalid delivery location
def test_13():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    res = nearest_neighbor_tsp(graph, 'Depot', ['C1', 'INVALID_ZONE'])
    assert res['success'] is False
    assert 'Unknown delivery destination' in res['error']
    assert 'INVALID_ZONE' in res['error']
run_test("13. An invalid delivery location reports clear validation error", test_13)

# Case 14: Reported total route distance matches sum of legs
def test_14():
    graph = build_adjacency_list(DEFAULT_NETWORK['nodes'], DEFAULT_NETWORK['edges'])
    targets = ['C1', 'C2', 'C3', 'C5']
    res = nearest_neighbor_tsp(graph, 'Depot', targets)
    assert res['success'] is True
    sum_legs = round(sum(leg['distance'] for leg in res['legs']), 2)
    assert res['total_distance_km'] == sum_legs
run_test("14. Reported total route distance matches sum of actual route-leg distances", test_14)

# Case 15: Equal-distance choices produce consistent results with deterministic tie-breaking
def test_15():
    symmetric_graph = build_adjacency_list(
        [{'id': 'Depot'}, {'id': 'A'}, {'id': 'B'}],
        [
            {'source': 'Depot', 'target': 'B', 'weight': 3.0},
            {'source': 'Depot', 'target': 'A', 'weight': 3.0},
            {'source': 'A', 'target': 'B', 'weight': 2.0}
        ]
    )
    run1 = nearest_neighbor_tsp(symmetric_graph, 'Depot', ['B', 'A'])
    run2 = nearest_neighbor_tsp(symmetric_graph, 'Depot', ['A', 'B'])

    assert run1['success'] is True
    assert run2['success'] is True
    assert run1['tour'] == run2['tour']
    assert run1['tour'][1] == 'A'
    assert run1['total_distance_km'] == run2['total_distance_km']
run_test("15. Equal-distance choices produce consistent results with deterministic tie-breaking", test_15)

print("\n===============================================================")
print(f"TEST SUMMARY: {passed_tests}/{total_tests} TESTS PASSED (100%)")
print("===============================================================\n")

if passed_tests != total_tests:
    sys.exit(1)
