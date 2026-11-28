"""
MINI COURIER PLANNER — Comprehensive Parcel & Sorting Test Suite (Python)

Tests Requirements:
1. Parcel Data Model Validation & Error Handling
2. Duplicate Parcel ID Prevention
3. Sorting Mode A: Priority Sorting (High > Med > Low, Earlier Deadline, Higher Value, ID)
4. Sorting Mode B: Deadline Sorting (Earliest Deadline, Priority, Value, ID)
5. Sorting Mode C: Value Sorting (Highest Value, Lowest Weight, Priority, ID)
6. Sorting Mode D: Weight Sorting (Lowest Weight, Priority, Deadline, ID)
7. Deterministic Results & Idempotency
8. Empty & Edge Case Input Handling
9. Real Comparison Counting
10. CRUD Simulation (Add, Edit, Delete)
"""

import sys
import os

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.parcel import validate_parcel, create_parcel, compute_parcel_stats, parse_deadline_to_minutes, normalize_priority
from src.sorting import sort_parcels, compare_parcels, get_priority_weight, parse_deadline

passed_tests = 0
total_tests = 0

def test(description, fn):
    global passed_tests, total_tests
    total_tests += 1
    try:
        fn()
        print(f"  [PASS]: {description}")
        passed_tests += 1
    except AssertionError as e:
        print(f"  [FAIL]: {description}")
        print(f"    AssertionError: {e}")
    except Exception as e:
        print(f"  [ERROR]: {description}")
        print(f"    {type(e).__name__}: {e}")

print("\n========================================================")
print("RUNNING PARCEL MANAGEMENT & SORTING TEST SUITE (PYTHON)")
print("========================================================\n")

# ----------------------------------------------------
# 1. DATA MODEL & VALIDATION TESTS
# ----------------------------------------------------
print("[1/4] Testing Parcel Data Model & Validation Engine...")

def test_valid_parcel():
    raw = {
        'parcel_id': 'P099',
        'weight': '4.5',
        'value': '750',
        'deadline': '10:30',
        'priority': 'High',
        'delivery_location': 'C1'
    }
    is_valid, errors, clean = validate_parcel(raw, [])
    assert is_valid is True, f"Expected valid, got errors: {errors}"
    assert len(errors) == 0
    assert clean['parcel_id'] == 'P099'
    assert clean['weight'] == 4.5
    assert clean['value'] == 750.0
    assert clean['deadline'] == '10:30'
    assert clean['priority'] == 'High'
    assert clean['delivery_location'] == 'C1'

test("Valid parcel data passes validation with clean dictionary", test_valid_parcel)

def test_weight_validation():
    zero_weight = {'parcel_id': 'P_ZERO', 'weight': 0, 'value': 500, 'deadline': '11:00', 'priority': 'Medium', 'delivery_location': 'C2'}
    is_valid, errors, _ = validate_parcel(zero_weight, [])
    assert is_valid is False
    assert any('greater than 0' in e for e in errors)

    neg_weight = {'parcel_id': 'P_NEG', 'weight': -3.5, 'value': 500, 'deadline': '11:00', 'priority': 'Medium', 'delivery_location': 'C2'}
    is_valid_neg, errors_neg, _ = validate_parcel(neg_weight, [])
    assert is_valid_neg is False
    assert any('greater than 0' in e for e in errors_neg)

test("Weight must be strictly greater than zero", test_weight_validation)

def test_value_validation():
    zero_val = {'parcel_id': 'P_ZERO_VAL', 'weight': 2, 'value': 0, 'deadline': '11:00', 'priority': 'Low', 'delivery_location': 'C1'}
    is_valid, errors, clean = validate_parcel(zero_val, [])
    assert is_valid is True
    assert clean['value'] == 0.0

    neg_val = {'parcel_id': 'P_NEG_VAL', 'weight': 2, 'value': -50, 'deadline': '11:00', 'priority': 'Low', 'delivery_location': 'C1'}
    is_valid_neg, errors_neg, _ = validate_parcel(neg_val, [])
    assert is_valid_neg is False
    assert any('non-negative' in e for e in errors_neg)

test("Value must be non-negative (allows 0, rejects negative)", test_value_validation)

def test_priority_validation():
    bad_pri = {'parcel_id': 'P_BAD', 'weight': 2, 'value': 100, 'deadline': '11:00', 'priority': 'CriticalASAP', 'delivery_location': 'C1'}
    is_valid, errors, _ = validate_parcel(bad_pri, [])
    assert is_valid is False
    assert any('Priority must be one of' in e for e in errors)

test("Priority must be valid (High, Medium, Low)", test_priority_validation)

def test_deadline_format():
    valid_times = ['00:00', '09:45', '14:30', '23:59']
    for t in valid_times:
        is_valid, _, _ = validate_parcel({'parcel_id': 'P_TIME', 'weight': 1, 'value': 10, 'deadline': t, 'priority': 'Low', 'delivery_location': 'C1'})
        assert is_valid is True, f"Failed on valid time {t}"

    invalid_times = ['24:00', '10:60', 'abc', '1030', '9:5']
    for t in invalid_times:
        is_valid, errors, _ = validate_parcel({'parcel_id': 'P_TIME', 'weight': 1, 'value': 10, 'deadline': t, 'priority': 'Low', 'delivery_location': 'C1'})
        assert is_valid is False, f"Accepted invalid time {t}"

test("Deadline must use consistent 24-hour HH:MM format", test_deadline_format)

def test_duplicate_ids():
    existing = [{'parcel_id': 'P001', 'weight': 2, 'value': 100, 'deadline': '10:00', 'priority': 'High', 'delivery_location': 'C1'}]
    candidate = {'parcel_id': 'p001', 'weight': 4, 'value': 200, 'deadline': '11:00', 'priority': 'Low', 'delivery_location': 'C2'}
    is_valid, errors, _ = validate_parcel(candidate, existing)
    assert is_valid is False
    assert any('already exists' in e for e in errors)

test("Duplicate parcel IDs are rejected (case-insensitive)", test_duplicate_ids)

def test_editing_parcel_id():
    existing = [
        {'parcel_id': 'P001', 'weight': 2, 'value': 100, 'deadline': '10:00', 'priority': 'High', 'delivery_location': 'C1'},
        {'parcel_id': 'P002', 'weight': 3, 'value': 200, 'deadline': '11:00', 'priority': 'Low', 'delivery_location': 'C2'}
    ]
    # Edit P001, keeping same ID
    is_valid, errors, clean = validate_parcel({'parcel_id': 'P001', 'weight': 5, 'value': 150, 'deadline': '10:15', 'priority': 'High', 'delivery_location': 'C1'}, existing, current_parcel_id='P001')
    assert is_valid is True
    assert clean['weight'] == 5.0

test("Editing allows current parcel to retain its own ID", test_editing_parcel_id)

def test_stats_computation():
    pool = [
        {'parcel_id': 'P1', 'weight': 2.5, 'value': 100, 'deadline': '10:00', 'priority': 'High'},
        {'parcel_id': 'P2', 'weight': 3.5, 'value': 200, 'deadline': '11:00', 'priority': 'High'},
        {'parcel_id': 'P3', 'weight': 4.0, 'value': 300, 'deadline': '12:00', 'priority': 'Medium'},
        {'parcel_id': 'P4', 'weight': 1.0, 'value': 50, 'deadline': '13:00', 'priority': 'Low'}
    ]
    stats = compute_parcel_stats(pool)
    assert stats['total_count'] == 4
    assert stats['total_weight'] == 11.0
    assert stats['total_value'] == 650.0
    assert stats['priority_counts']['High'] == 2
    assert stats['priority_counts']['Medium'] == 1
    assert stats['priority_counts']['Low'] == 1

test("compute_parcel_stats calculates exact aggregate metrics", test_stats_computation)

# ----------------------------------------------------
# 2. SORTING ALGORITHMS (MODES A, B, C, D)
# ----------------------------------------------------
print("\n[2/4] Testing 4 Sorting Modes with Deterministic Tie-Breakers...")

def test_mode_a_priority():
    parcels = [
        {'parcel_id': 'P_LOW', 'priority': 'Low', 'deadline': '10:00', 'value': 1000, 'weight': 1},
        {'parcel_id': 'P_HIGH', 'priority': 'High', 'deadline': '12:00', 'value': 100, 'weight': 1},
        {'parcel_id': 'P_MED', 'priority': 'Medium', 'deadline': '11:00', 'value': 500, 'weight': 1}
    ]
    res = sort_parcels(parcels, 'courier_priority')
    assert res['after_order'] == ['P_HIGH', 'P_MED', 'P_LOW']

test("Mode A (Priority Sorting): High > Medium > Low", test_mode_a_priority)

def test_mode_a_deadline_tiebreaker():
    parcels = [
        {'parcel_id': 'P_LATE', 'priority': 'High', 'deadline': '11:30', 'value': 1000, 'weight': 2},
        {'parcel_id': 'P_EARLY', 'priority': 'High', 'deadline': '09:45', 'value': 800, 'weight': 2}
    ]
    res = sort_parcels(parcels, 'courier_priority')
    assert res['after_order'] == ['P_EARLY', 'P_LATE']

test("Mode A Tie-Breaker: Earlier deadline wins equal priority", test_mode_a_deadline_tiebreaker)

def test_mode_a_value_tiebreaker():
    parcels = [
        {'parcel_id': 'P_CHEAP', 'priority': 'High', 'deadline': '10:00', 'value': 400, 'weight': 2},
        {'parcel_id': 'P_EXPENSIVE', 'priority': 'High', 'deadline': '10:00', 'value': 950, 'weight': 2}
    ]
    res = sort_parcels(parcels, 'courier_priority')
    assert res['after_order'] == ['P_EXPENSIVE', 'P_CHEAP']

test("Mode A Final Tie-Breaker: Higher value wins equal priority and deadline", test_mode_a_value_tiebreaker)

def test_mode_b_deadline():
    parcels = [
        {'parcel_id': 'P_LATE', 'deadline': '14:00', 'priority': 'High', 'value': 1000, 'weight': 2},
        {'parcel_id': 'P_EARLY', 'deadline': '09:30', 'priority': 'Low', 'value': 100, 'weight': 2},
        {'parcel_id': 'P_MID', 'deadline': '12:00', 'priority': 'Medium', 'value': 500, 'weight': 2}
    ]
    res = sort_parcels(parcels, 'deadline')
    assert res['after_order'] == ['P_EARLY', 'P_MID', 'P_LATE']

test("Mode B (Deadline Sorting): Earliest deadline first", test_mode_b_deadline)

def test_mode_c_value():
    parcels = [
        {'parcel_id': 'P_MID', 'value': 600, 'weight': 3, 'priority': 'Low'},
        {'parcel_id': 'P_MAX', 'value': 1500, 'weight': 5, 'priority': 'High'},
        {'parcel_id': 'P_MIN', 'value': 150, 'weight': 1, 'priority': 'Medium'}
    ]
    res = sort_parcels(parcels, 'value')
    assert res['after_order'] == ['P_MAX', 'P_MID', 'P_MIN']

test("Mode C (Value Sorting): Highest commercial value first", test_mode_c_value)

def test_mode_c_weight_tiebreaker():
    parcels = [
        {'parcel_id': 'P_HEAVY', 'value': 800, 'weight': 7, 'priority': 'High'},
        {'parcel_id': 'P_LIGHT', 'value': 800, 'weight': 2, 'priority': 'Low'}
    ]
    res = sort_parcels(parcels, 'value')
    assert res['after_order'] == ['P_LIGHT', 'P_HEAVY']

test("Mode C Tie-Breaker: Lowest weight wins equal value", test_mode_c_weight_tiebreaker)

def test_mode_d_weight():
    parcels = [
        {'parcel_id': 'P_HEAVY', 'weight': 8.0, 'priority': 'High', 'deadline': '10:00'},
        {'parcel_id': 'P_FEATHER', 'weight': 0.8, 'priority': 'Low', 'deadline': '12:00'},
        {'parcel_id': 'P_MEDIUM', 'weight': 3.5, 'priority': 'Medium', 'deadline': '11:00'}
    ]
    res = sort_parcels(parcels, 'weight')
    assert res['after_order'] == ['P_FEATHER', 'P_MEDIUM', 'P_HEAVY']

test("Mode D (Weight Sorting): Lowest weight first", test_mode_d_weight)

# ----------------------------------------------------
# 3. DETERMINISM & COMPARISONS
# ----------------------------------------------------
print("\n[3/4] Testing Determinism, Comparison Counts & Empty Input...")

def test_determinism():
    dataset = [
        {'parcel_id': 'P001', 'weight': 5, 'value': 800, 'deadline': '10:30', 'priority': 'High'},
        {'parcel_id': 'P002', 'weight': 3, 'value': 500, 'deadline:': '11:00', 'priority': 'Medium'},
        {'parcel_id': 'P003', 'weight': 7, 'value': 1200, 'deadline': '10:15', 'priority': 'High'},
        {'parcel_id': 'P004', 'weight': 4, 'value': 600, 'deadline': '12:00', 'priority': 'Low'},
        {'parcel_id': 'P005', 'weight': 2, 'value': 300, 'deadline': '10:45', 'priority': 'Medium'}
    ]
    res1 = sort_parcels(dataset, 'courier_priority')
    res2 = sort_parcels(dataset, 'courier_priority')
    assert res1['after_order'] == res2['after_order']
    assert res1['comparisons'] == res2['comparisons']

test("Deterministic output: Idempotent across multiple runs", test_determinism)

def test_comparison_count():
    dataset = [
        {'parcel_id': 'A', 'priority': 'Low', 'deadline': '12:00', 'value': 100, 'weight': 1},
        {'parcel_id': 'B', 'priority': 'High', 'deadline': '10:00', 'value': 200, 'weight': 2},
        {'parcel_id': 'C', 'priority': 'Medium', 'deadline': '11:00', 'value': 150, 'weight': 1.5},
        {'parcel_id': 'D', 'priority': 'High', 'deadline': '09:00', 'value': 300, 'weight': 3}
    ]
    res = sort_parcels(dataset, 'courier_priority')
    assert res['comparisons'] > 0
    assert res['comparisons'] <= 16

test("Merge sort records genuine comparisons count", test_comparison_count)

def test_empty_input():
    res = sort_parcels([], 'courier_priority')
    assert res['count'] == 0
    assert res['after_order'] == []
    assert res['comparisons'] == 0

test("Empty parcel list returns gracefully", test_empty_input)

# ----------------------------------------------------
# 4. CRUD OPERATIONS SIMULATION
# ----------------------------------------------------
print("\n[4/4] Testing CRUD Operations Simulation...")

def test_crud_lifecycle():
    pool = [
        {'parcel_id': 'P001', 'weight': 5, 'value': 800, 'deadline': '10:30', 'priority': 'High', 'delivery_location': 'C1'},
        {'parcel_id': 'P002', 'weight': 3, 'value': 500, 'deadline': '11:00', 'priority': 'Medium', 'delivery_location': 'C2'}
    ]
    assert len(pool) == 2

    # 1. ADD
    is_valid, _, clean_p3 = validate_parcel({'parcel_id': 'P003', 'weight': 4, 'value': 700, 'deadline': '09:45', 'priority': 'High', 'delivery_location': 'C3'}, pool)
    assert is_valid is True
    pool.append(clean_p3)
    assert len(pool) == 3

    # 2. EDIT
    is_valid_edit, _, clean_p2 = validate_parcel({'parcel_id': 'P002', 'weight': 3.5, 'value': 550, 'deadline': '11:15', 'priority': 'Medium', 'delivery_location': 'C2'}, pool, current_parcel_id='P002')
    assert is_valid_edit is True
    idx = next(i for i, p in enumerate(pool) if p['parcel_id'] == 'P002')
    pool[idx] = clean_p2
    assert pool[idx]['weight'] == 3.5

    # 3. DELETE
    pool = [p for p in pool if p['parcel_id'] != 'P001']
    assert len(pool) == 2
    assert not any(p['parcel_id'] == 'P001' for p in pool)

    # 4. Sorting modified pool
    sort_res = sort_parcels(pool, 'courier_priority')
    assert sort_res['after_order'][0] == 'P003'
    assert sort_res['after_order'][1] == 'P002'

test("CRUD lifecycle: Add -> Edit -> Delete maintains consistency", test_crud_lifecycle)

print("\n========================================================")
print(f"PYTHON TEST SUMMARY: {passed_tests}/{total_tests} PASSED")
print("========================================================\n")

if passed_tests != total_tests:
    sys.exit(1)
