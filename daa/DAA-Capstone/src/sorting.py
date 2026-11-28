"""
MINI COURIER PLANNER — Sorting & Prioritization Module (Python)
Implements deterministic Divide-and-Conquer Merge Sort for candidate courier parcels.
Target Time Complexity: O(n log n). Space Complexity: O(n).

Supported Modes:
1. Priority Sorting (High > Medium > Low; tie-breakers: Earlier Deadline -> Higher Value -> ID)
2. Deadline Sorting (Earliest Deadline First; tie-breakers: Priority -> Value -> ID)
3. Value Sorting (Highest Value First; tie-breakers: Lowest Weight -> Priority -> ID)
4. Weight Sorting (Lowest Weight First; tie-breakers: Priority -> Deadline -> ID)
"""

from typing import List, Dict, Any, Tuple

def get_priority_weight(priority: Any) -> int:
    if isinstance(priority, (int, float)):
        return int(priority)
    if not priority:
        return 1
    p = str(priority).strip().lower()
    if p.startswith('high') or p == '3':
        return 3
    if p.startswith('med') or p == '2':
        return 2
    if p.startswith('low') or p == '1':
        return 1
    return 1

def parse_deadline(deadline: Any) -> int:
    if isinstance(deadline, (int, float)):
        return int(deadline) * 60
    if not deadline:
        return 1440
    s = str(deadline).strip()
    if ':' in s:
        parts = s.split(':')
        h = int(parts[0]) if parts[0].isdigit() else 0
        m = int(parts[1]) if parts[1].isdigit() else 0
        return h * 60 + m
    import re
    match = re.search(r'\d+', s)
    if match:
        return int(match.group()) * 60
    return 1440

def compare_parcels(a: Dict[str, Any], b: Dict[str, Any], criteria: str = 'courier_priority') -> int:
    pA = get_priority_weight(a.get('priority', 1))
    pB = get_priority_weight(b.get('priority', 1))
    dA = parse_deadline(a.get('deadline', '12:00'))
    dB = parse_deadline(b.get('deadline', '12:00'))
    vA = float(a.get('value', 0))
    vB = float(b.get('value', 0))
    wA = float(a.get('weight', 0))
    wB = float(b.get('weight', 0))
    idA = str(a.get('parcel_id') or a.get('id') or '')
    idB = str(b.get('parcel_id') or b.get('id') or '')

    norm_criteria = 'courier_priority' if criteria == 'priority' else criteria

    # A. Priority Sorting
    if norm_criteria == 'courier_priority':
        if pA != pB:
            return -1 if pA > pB else 1  # High > Med > Low
        if dA != dB:
            return -1 if dA < dB else 1  # Earlier deadline
        if vA != vB:
            return -1 if vA > vB else 1  # Higher value
        if wA != wB:
            return -1 if wA < wB else 1  # Lower weight
        return -1 if idA < idB else (1 if idA > idB else 0)

    # B. Deadline Sorting
    if norm_criteria == 'deadline':
        if dA != dB:
            return -1 if dA < dB else 1  # Earliest deadline first
        if pA != pB:
            return -1 if pA > pB else 1  # Priority tie-breaker
        if vA != vB:
            return -1 if vA > vB else 1  # Value tie-breaker
        return -1 if idA < idB else (1 if idA > idB else 0)

    # C. Value Sorting
    if norm_criteria == 'value':
        if vA != vB:
            return -1 if vA > vB else 1  # Highest value first
        if wA != wB:
            return -1 if wA < wB else 1  # Lowest weight first
        if pA != pB:
            return -1 if pA > pB else 1  # Priority tie-breaker
        return -1 if idA < idB else (1 if idA > idB else 0)

    # D. Weight Sorting
    if norm_criteria == 'weight':
        if wA != wB:
            return -1 if wA < wB else 1  # Lowest weight first
        if pA != pB:
            return -1 if pA > pB else 1  # Priority tie-breaker
        if dA != dB:
            return -1 if dA < dB else 1  # Deadline tie-breaker
        return -1 if idA < idB else (1 if idA > idB else 0)

    return 0

def merge_sort_parcels(arr: List[Dict[str, Any]], criteria: str = 'courier_priority') -> Tuple[List[Dict[str, Any]], int]:
    comparison_count = 0

    def _merge_sort(sub_arr: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        nonlocal comparison_count
        if len(sub_arr) <= 1:
            return list(sub_arr)
        mid = len(sub_arr) // 2
        left = _merge_sort(sub_arr[:mid])
        right = _merge_sort(sub_arr[mid:])

        result = []
        i = j = 0
        while i < len(left) and j < len(right):
            comparison_count += 1
            if compare_parcels(left[i], right[j], criteria) <= 0:
                result.append(left[i])
                i += 1
            else:
                result.append(right[j])
                j += 1
        result.extend(left[i:])
        result.extend(right[j:])
        return result

    sorted_list = _merge_sort(arr)
    return sorted_list, comparison_count

def sort_parcels(parcels: List[Dict[str, Any]], criteria: str = 'courier_priority') -> Dict[str, Any]:
    norm_criteria = 'courier_priority' if criteria == 'priority' else criteria
    before_order = [p.get('parcel_id') or p.get('id') for p in parcels]
    sorted_list, comps = merge_sort_parcels(parcels, norm_criteria)
    after_order = [p.get('parcel_id') or p.get('id') for p in sorted_list]
    return {
        'sorted_parcels': sorted_list,
        'before_order': before_order,
        'after_order': after_order,
        'criteria': norm_criteria,
        'count': len(sorted_list),
        'comparisons': comps
    }
