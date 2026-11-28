"""
MINI COURIER PLANNER — 0/1 Knapsack Dynamic Programming Optimizer (Python)

Implements 2D Dynamic Programming algorithm for discrete vehicle payload optimization:
- State: DP[i][w] = maximum achievable value using first i parcels within capacity w
- Recurrence:
    DP[0][w] = 0, DP[i][0] = 0
    DP[i][w] = DP[i-1][w]                                    if weight[i] > w
    DP[i][w] = max(DP[i-1][w], value[i] + DP[i-1][w-weight[i]]) otherwise
- Backtracking: Recovers optimal subset with deterministic tie-breaking
- Integer Weight Scaling: Converts fractional weights (e.g. 0.5 kg, 2.5 kg) to exact integer subproblems
- Decoupled & Deterministic: Evaluates canonical parcel ordering independently of UI sorting views
- Time Complexity: O(n · W) pseudo-polynomial
- Space Complexity: O(n · W) auxiliary table matrix
"""

from typing import List, Dict, Any, Tuple

def determine_scale_factor(parcels: List[Dict[str, Any]], capacity: float) -> Tuple[int, str]:
    max_decimals = 0

    def get_decimals(num: Any) -> int:
        if num is None:
            return 0
        s = str(num).strip()
        if '.' in s:
            return len(s.split('.')[1].rstrip('0'))
        return 0

    max_decimals = max(max_decimals, get_decimals(capacity))
    for p in parcels:
        max_decimals = max(max_decimals, get_decimals(p.get('weight', 0)))

    if max_decimals == 0:
        return 1, '1 kg'
    elif max_decimals == 1:
        return 10, '0.1 kg (100g)'
    else:
        return 100, '0.01 kg (10g)'

def solve_01_knapsack(parcels: List[Dict[str, Any]], capacity: float) -> Dict[str, Any]:
    try:
        W_float = max(0.0, float(capacity))
    except (ValueError, TypeError):
        W_float = 0.0

    # Sanitize and canonically sort parcels by parcel_id ASC
    raw_list = [p for p in parcels if isinstance(p, dict)]
    canonical_parcels = []
    for idx, p in enumerate(raw_list):
        pid = str(p.get('parcel_id') or p.get('id') or f"P{idx+1:03d}").strip()
        try:
            wt = max(0.0, float(p.get('weight', 0)))
        except (ValueError, TypeError):
            wt = 0.0
        try:
            val = max(0.0, float(p.get('value', 0)))
        except (ValueError, TypeError):
            val = 0.0

        canonical_parcels.append({
            'id': pid,
            'parcel_id': pid,
            'weight': int(wt) if wt.is_integer() else wt,
            'value': int(val) if val.is_integer() else val,
            'priority': p.get('priority', 'Medium'),
            'deadline': p.get('deadline', '12:00'),
            'delivery_location': p.get('delivery_location', 'C1'),
            'original_index': idx
        })
    canonical_parcels.sort(key=lambda x: x['parcel_id'])

    n = len(canonical_parcels)
    scale, unit = determine_scale_factor(canonical_parcels, W_float)
    W = round(W_float * scale)

    # Edge cases: 0 capacity or empty parcel list
    if n == 0 or W == 0:
        empty_dp = [[0] * (W + 1) for _ in range(n + 1)]
        return {
            'capacity': W_float,
            'scaled_capacity': W,
            'scale_factor': scale,
            'weight_unit': unit,
            'item_count': n,
            'parcels': canonical_parcels,
            'dp_table': empty_dp,
            'optimal_value': 0,
            'selected_parcel_ids': [],
            'selected_parcels': [],
            'unselected_parcels': canonical_parcels,
            'total_weight': 0.0,
            'total_value': 0.0,
            'remaining_capacity': W_float,
            'utilization_percent': 0.0,
            'tie_breaker_rule': 'Exclude on equal value (prefers lighter subset / fewer items)',
            'status': 'OPTIMAL 0/1 KNAPSACK SOLUTION'
        }

    # Allocate DP Table: (n+1) x (W+1)
    dp = [[0] * (W + 1) for _ in range(n + 1)]

    # State transitions
    for i in range(1, n + 1):
        item = canonical_parcels[i - 1]
        wi = round(float(item['weight']) * scale)
        vi = int(item['value'])

        for w in range(W + 1):
            if wi > w:
                dp[i][w] = dp[i - 1][w]
            else:
                exclude_val = dp[i - 1][w]
                include_val = vi + dp[i - 1][w - wi]
                dp[i][w] = max(exclude_val, include_val)

    optimal_value = dp[n][W]

    # Backtracking path reconstruction
    selected_parcels = []
    unselected_parcels = []
    backtrack_path = []
    parcel_decisions = []
    curr_w = W

    for i in range(n, 0, -1):
        item = canonical_parcels[i - 1]
        wi = round(float(item['weight']) * scale)
        vi = int(item['value'])

        backtrack_path.append((i, curr_w))
        current_cell = dp[i][curr_w]
        prev_cell = dp[i - 1][curr_w]

        # If current cell value differs from previous row, item i was included
        if curr_w >= wi and current_cell != prev_cell:
            selected_parcels.append(item)
            parcel_decisions.append({
                'parcel_id': item['id'],
                'selected': True,
                'reason': f"Selected because DP[{i}][{curr_w}] ({current_cell}) > DP[{i-1}][{curr_w}] ({prev_cell}). Including {item['id']} (+{vi}) yields strictly optimal state."
            })
            curr_w -= wi
        else:
            reason = f"Excluded because weight ({item['weight']} kg) exceeds subproblem capacity ({curr_w / scale:.1f} kg)." if wi > curr_w else f"Excluded because excluding yields equal value DP[{i-1}][{curr_w}] = {current_cell}."
            unselected_parcels.append({
                **item,
                'exclusion_reason': reason
            })
            parcel_decisions.append({
                'parcel_id': item['id'],
                'selected': False,
                'reason': reason
            })

    selected_parcels.reverse()
    unselected_parcels.reverse()
    parcel_decisions.reverse()

    total_weight = round(sum(float(p['weight']) for p in selected_parcels), 2)
    total_value = sum(float(p['value']) for p in selected_parcels)
    remaining_cap = round(max(0.0, W_float - total_weight), 2)
    utilization = round((total_weight / W_float) * 100, 1) if W_float > 0 else 0.0

    return {
        'capacity': W_float,
        'scaled_capacity': W,
        'scale_factor': scale,
        'weight_unit': unit,
        'item_count': n,
        'parcels': canonical_parcels,
        'dp_table': dp,
        'optimal_value': optimal_value,
        'selected_parcel_ids': [p['id'] for p in selected_parcels],
        'selected_parcels': selected_parcels,
        'unselected_parcels': unselected_parcels,
        'total_weight': total_weight,
        'total_value': total_value,
        'remaining_capacity': remaining_cap,
        'utilization_percent': utilization,
        'parcel_decisions': parcel_decisions,
        'parcelDecisions': parcel_decisions,
        'all_parcels_with_decisions': parcel_decisions,
        'allParcelsWithDecisions': parcel_decisions,
        'tie_breaker_rule': 'Exclude on equal value (prefers lighter subset / fewer items)',
        'status': 'OPTIMAL 0/1 KNAPSACK SOLUTION'
    }


# Backwards compatibility / convention alias
knapsack_01_dp = solve_01_knapsack

