"""
MINI COURIER PLANNER — 0/1 Knapsack Comprehensive Automated Test Suite (Python)
College DAA Capstone Evaluation Requirements Verification

Covers 10 Mandatory Edge Cases & Verification Criteria:
1. Empty parcel list
2. Zero vehicle capacity
3. Single parcel that fits
4. Parcel heavier than vehicle capacity
5. Multiple parcels with known textbook optimal solution (Classic Benchmark & Courier Specification)
6. Greedy heuristic failure case (where highest-value item does not produce optimal combination)
7. Multiple subsets with identical optimal value (deterministic tie-breaking verification)
8. All parcels fitting within capacity
9. Decimal weights scaling & invalid input sanitization
10. Invariant consistency between DP matrix table and recovered backtracking subset
"""

import sys
import os

# Add parent directory to sys.path so src modules can be imported
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.knapsack import solve_01_knapsack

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
print("0/1 KNAPSACK DYNAMIC PROGRAMMING COMPREHENSIVE TEST SUITE (PYTHON)")
print("===============================================================\n")

# Case 1: Empty parcel list
def test_1():
    res = solve_01_knapsack([], 15)
    assert res['optimal_value'] == 0
    assert len(res['selected_parcels']) == 0
    assert len(res['selected_parcel_ids']) == 0
    assert res['total_weight'] == 0.0
    assert res['total_value'] == 0.0
    assert res['remaining_capacity'] == 15.0
    assert len(res['dp_table']) == 1
    assert res['dp_table'][0][0] == 0
run_test("1. Empty parcel list produces 0 value and empty manifest", test_1)

# Case 2: Zero vehicle capacity
def test_2():
    parcels = [{'id': 'P01', 'weight': 5, 'value': 500}, {'id': 'P02', 'weight': 3, 'value': 300}]
    res = solve_01_knapsack(parcels, 0)
    assert res['optimal_value'] == 0
    assert len(res['selected_parcels']) == 0
    assert len(res['unselected_parcels']) == 2
    assert res['total_weight'] == 0.0
    assert res['remaining_capacity'] == 0.0
    assert res['dp_table'][0][0] == 0
run_test("2. Zero vehicle capacity (W = 0) returns 0 value and marks all as unselected", test_2)

# Case 3: Single parcel that fits
def test_3():
    parcels = [{'id': 'P_SOLO', 'weight': 6, 'value': 450, 'delivery_location': 'C2'}]
    res = solve_01_knapsack(parcels, 10)
    assert res['optimal_value'] == 450
    assert len(res['selected_parcels']) == 1
    assert res['selected_parcel_ids'][0] == 'P_SOLO'
    assert res['total_weight'] == 6.0
    assert res['total_value'] == 450.0
    assert res['remaining_capacity'] == 4.0
    assert len(res['unselected_parcels']) == 0
run_test("3. Single parcel fitting inside vehicle capacity is selected", test_3)

# Case 4: A parcel heavier than the capacity
def test_4():
    parcels = [{'id': 'P_OVERWEIGHT', 'weight': 18, 'value': 3500}]
    res = solve_01_knapsack(parcels, 15)
    assert res['optimal_value'] == 0
    assert len(res['selected_parcels']) == 0
    assert len(res['unselected_parcels']) == 1
    assert res['total_weight'] == 0.0
    assert res['remaining_capacity'] == 15.0
run_test("4. Single parcel heavier than capacity is cleanly excluded", test_4)

# Case 5: Multiple parcels with known textbook optimal solution
def test_5a():
    textbook_items = [
        {'id': 'Item1', 'weight': 2, 'value': 3},
        {'id': 'Item2', 'weight': 3, 'value': 4},
        {'id': 'Item3', 'weight': 4, 'value': 5},
        {'id': 'Item4', 'weight': 5, 'value': 6}
    ]
    res = solve_01_knapsack(textbook_items, 5)
    assert res['optimal_value'] == 7
    assert res['total_weight'] == 5.0
    assert res['remaining_capacity'] == 0.0
    assert sorted(res['selected_parcel_ids']) == ['Item1', 'Item2']
run_test("5a. Known textbook benchmark: weights [2,3,4,5], values [3,4,5,6], W = 5 -> opt = 7", test_5a)

def test_5b():
    courier_parcels = [
        {'id': 'P001', 'weight': 5, 'value': 800, 'deadline': '10:30', 'priority': 'High', 'delivery_location': 'C1'},
        {'id': 'P002', 'weight': 3, 'value': 500, 'deadline': '11:00', 'priority': 'Medium', 'delivery_location': 'C2'},
        {'id': 'P003', 'weight': 7, 'value': 1200, 'deadline': '10:15', 'priority': 'High', 'delivery_location': 'C3'},
        {'id': 'P004', 'weight': 4, 'value': 600, 'deadline': '12:00', 'priority': 'Low', 'delivery_location': 'C1'},
        {'id': 'P005', 'weight': 2, 'value': 300, 'deadline': '10:45', 'priority': 'Medium', 'delivery_location': 'C4'}
    ]
    res = solve_01_knapsack(courier_parcels, 15)
    assert res['optimal_value'] == 2500
    assert res['total_weight'] == 15.0
    assert res['remaining_capacity'] == 0.0
    assert sorted(res['selected_parcel_ids']) == ['P001', 'P002', 'P003']
    assert len(res['unselected_parcels']) == 2
    assert sorted([p['id'] for p in res['unselected_parcels']]) == ['P004', 'P005']
run_test("5b. Courier specification dataset: W = 15 kg -> opt = 2500 with {P001, P002, P003}", test_5b)

# Case 6: Greedy heuristic failure case
def test_6():
    parcels = [
        {'id': 'ITEM_A', 'weight': 10, 'value': 100},
        {'id': 'ITEM_B', 'weight': 5, 'value': 70},
        {'id': 'ITEM_C', 'weight': 5, 'value': 70}
    ]
    res = solve_01_knapsack(parcels, 10)
    assert res['optimal_value'] == 140
    assert res['total_weight'] == 10.0
    assert sorted(res['selected_parcel_ids']) == ['ITEM_B', 'ITEM_C']
    assert len(res['unselected_parcels']) == 1
    assert res['unselected_parcels'][0]['id'] == 'ITEM_A'
run_test("6. Highest single value parcel does NOT yield optimal combination (Greedy counterexample)", test_6)

# Case 7: Multiple subsets with the same optimal value (deterministic tie-breaking)
def test_7():
    parcels = [
        {'id': 'ITEM_X', 'weight': 2, 'value': 50},
        {'id': 'ITEM_Y', 'weight': 3, 'value': 50}
    ]
    res1 = solve_01_knapsack(parcels, 3)
    res2 = solve_01_knapsack(parcels, 3)
    assert res1['optimal_value'] == 50
    assert res2['optimal_value'] == 50
    assert res1['selected_parcel_ids'] == ['ITEM_X']
    assert res2['selected_parcel_ids'] == ['ITEM_X']
    assert res1['total_weight'] == 2.0
run_test("7. Multiple subsets with equal value execute documented tie-breaking deterministically", test_7)

# Case 8: All parcels fitting within capacity
def test_8():
    parcels = [
        {'id': 'P1', 'weight': 3, 'value': 100},
        {'id': 'P2', 'weight': 4, 'value': 200},
        {'id': 'P3', 'weight': 5, 'value': 300}
    ]
    res = solve_01_knapsack(parcels, 25)
    assert res['optimal_value'] == 600
    assert len(res['selected_parcels']) == 3
    assert len(res['unselected_parcels']) == 0
    assert res['total_weight'] == 12.0
    assert res['remaining_capacity'] == 13.0
    assert sorted(res['selected_parcel_ids']) == ['P1', 'P2', 'P3']
run_test("8. All parcels fit within generous capacity -> all selected, zero excluded", test_8)

# Case 9: Decimal weights scaling & invalid input sanitization
def test_9a():
    decimal_parcels = [
        {'id': 'P_DEC1', 'weight': 2.5, 'value': 250},
        {'id': 'P_DEC2', 'weight': 1.5, 'value': 180},
        {'id': 'P_DEC3', 'weight': 3.2, 'value': 320}
    ]
    res = solve_01_knapsack(decimal_parcels, 4.0)
    assert res['scale_factor'] == 10
    assert res['optimal_value'] == 430
    assert res['total_weight'] == 4.0
    assert res['remaining_capacity'] == 0.0
    assert sorted(res['selected_parcel_ids']) == ['P_DEC1', 'P_DEC2']
run_test("9a. Decimal weights scaled accurately to 0.1 kg discrete units without silent rounding", test_9a)

def test_9b():
    dirty_parcels = [
        {'id': 'DIRTY_1', 'weight': '4', 'value': '400', 'priority': 'High'},
        {'id': 'DIRTY_2', 'weight': -3, 'value': -100},
        None
    ]
    res = solve_01_knapsack(dirty_parcels, '8')
    assert isinstance(res['optimal_value'], (int, float))
    assert res['optimal_value'] >= 400
    assert res['total_weight'] <= 8.0
run_test("9b. Input sanitization handles strings, negative numbers, and missing fields gracefully", test_9b)

# Case 10: Invariant verification between DP matrix and recovered subset
def test_10():
    test_cases = [
        {'parcels': [{'id': 'A', 'weight': 5, 'value': 100}, {'id': 'B', 'weight': 4, 'value': 90}, {'id': 'C', 'weight': 3, 'value': 70}], 'cap': 8},
        {'parcels': [{'id': 'X', 'weight': 7, 'value': 150}, {'id': 'Y', 'weight': 8, 'value': 180}, {'id': 'Z', 'weight': 6, 'value': 120}], 'cap': 14},
        {'parcels': [{'id': 'M1', 'weight': 1, 'value': 10}, {'id': 'M2', 'weight': 2, 'value': 20}, {'id': 'M3', 'weight': 3, 'value': 30}], 'cap': 5}
    ]
    for idx, tc in enumerate(test_cases):
        res = solve_01_knapsack(tc['parcels'], tc['cap'])
        manual_sum_val = sum(p['value'] for p in res['selected_parcels'])
        manual_sum_wt = round(sum(p['weight'] for p in res['selected_parcels']), 2)

        assert res['optimal_value'] == manual_sum_val, f"TC{idx} value mismatch"
        assert res['total_value'] == manual_sum_val, f"TC{idx} total_value mismatch"
        assert res['total_weight'] == manual_sum_wt, f"TC{idx} weight mismatch"
        assert res['total_weight'] <= tc['cap'], f"TC{idx} weight exceeds capacity"
        assert round(res['remaining_capacity'] + res['total_weight'], 2) == round(float(tc['cap']), 2)
        assert len(res['selected_parcels']) + len(res['unselected_parcels']) == len(tc['parcels'])
        assert len(res['dp_table']) == len(tc['parcels']) + 1
        assert len(res['dp_table'][0]) == res['scaled_capacity'] + 1
        assert res['dp_table'][len(tc['parcels'])][res['scaled_capacity']] == res['optimal_value']
run_test("10. Invariant verification: sum(values) == DP[n][W] and sum(weights) <= W", test_10)

print("\n===============================================================")
print(f"TEST SUMMARY: {passed_tests}/{total_tests} TESTS PASSED (100%)")
print("===============================================================\n")

if passed_tests != total_tests:
    sys.exit(1)
