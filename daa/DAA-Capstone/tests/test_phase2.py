"""
MINI COURIER PLANNER — Python Test Suite (Phase 2)
Tests Divide-and-Conquer Merge Sort and 0/1 Knapsack Dynamic Programming.
"""

import sys
import os

# Add src directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.sorting import sort_parcels, get_priority_weight, parse_deadline
from src.knapsack import solve_01_knapsack

# Ensure UTF-8 output on Windows
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass

def run_tests():
    passed = 0
    total = 0

    def test(desc, condition):
        nonlocal passed, total
        total += 1
        if condition:
            print(f"  [PASS] {desc}")
            passed += 1
        else:
            print(f"  [FAIL] {desc}")

    print("\n========================================")
    print("RUNNING PYTHON PHASE 2 ALGORITHM TEST SUITE")
    print("========================================\n")

    print("[1/2] Testing Sorting Prioritization...")
    test("Priority weight mapping", get_priority_weight("High") == 3 and get_priority_weight("Low") == 1)
    test("Deadline parsing", parse_deadline("10:30") == 630 and parse_deadline("09:45") == 585)

    p_list = [
        {"id": "P_LOW", "priority": "Low", "deadline": "10:00", "value": 1000, "weight": 1},
        {"id": "P_HIGH", "priority": "High", "deadline": "12:00", "value": 100, "weight": 1},
        {"id": "P_MED", "priority": "Medium", "deadline": "11:00", "value": 500, "weight": 1}
    ]
    res_sort = sort_parcels(p_list, "courier_priority")
    test("Priority order High -> Med -> Low", res_sort["after_order"] == ["P_HIGH", "P_MED", "P_LOW"])

    p_tie = [
        {"id": "P_LATE", "priority": "High", "deadline": "11:30", "value": 1000, "weight": 2},
        {"id": "P_EARLY", "priority": "High", "deadline": "10:15", "value": 800, "weight": 2}
    ]
    res_tie = sort_parcels(p_tie, "courier_priority")
    test("Deadline tie-breaker earlier first", res_tie["after_order"] == ["P_EARLY", "P_LATE"])

    print("\n[2/2] Testing 0/1 Knapsack Dynamic Programming...")
    test("Empty parcel list returns 0", solve_01_knapsack([], 15)["optimal_value"] == 0)
    test("Zero capacity returns 0", solve_01_knapsack([{"id": "P1", "weight": 5, "value": 100}], 0)["optimal_value"] == 0)

    # Classic benchmark
    items = [
        {"id": "I1", "weight": 2, "value": 3},
        {"id": "I2", "weight": 3, "value": 4},
        {"id": "I3", "weight": 4, "value": 5},
        {"id": "I4", "weight": 5, "value": 6}
    ]
    res_ks = solve_01_knapsack(items, 5)
    test("Benchmark knapsack optimal value 7", res_ks["optimal_value"] == 7)
    test("Benchmark knapsack total weight 5", res_ks["total_weight"] == 5)

    # Courier dataset verification
    courier_items = [
        {"id": "P001", "weight": 5, "value": 800, "deadline": "10:30", "priority": "High"},
        {"id": "P002", "weight": 3, "value": 500, "deadline": "11:00", "priority": "Medium"},
        {"id": "P003", "weight": 7, "value": 1200, "deadline": "10:15", "priority": "High"},
        {"id": "P004", "weight": 4, "value": 600, "deadline": "12:00", "priority": "Low"},
        {"id": "P005", "weight": 2, "value": 300, "deadline": "10:45", "priority": "Medium"}
    ]
    res_courier = solve_01_knapsack(courier_items, 15)
    test("Courier dataset optimal value 2500", res_courier["optimal_value"] == 2500)
    test("Courier dataset total weight 15", res_courier["total_weight"] == 15)
    selected_ids = sorted([p["id"] for p in res_courier["selected_parcels"]])
    test("Courier dataset selected P001, P002, P003", selected_ids == ["P001", "P002", "P003"])

    print("\n========================================")
    print(f"PYTHON TEST RESULTS: {passed}/{total} PASSED")
    print("========================================\n")

    if passed != total:
        sys.exit(1)

if __name__ == '__main__':
    run_tests()
