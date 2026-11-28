"""
MINI COURIER PLANNER — Parcel Data Model & Validation Engine (Python)
Reusable data structure, parsing utilities, and strict validation logic.

Fields:
- parcel_id: str (unique, non-empty)
- weight: float / int (> 0)
- value: float / int (>= 0)
- deadline: str ("HH:MM", 00:00 - 23:59)
- priority: str ("High" | "Medium" | "Low")
- delivery_location: str (e.g. "C1", "C2", ...)
"""

import re
from typing import List, Dict, Any, Optional, Tuple

VALID_PRIORITIES = ['High', 'Medium', 'Low']
TIME_REGEX = re.compile(r'^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$')

def parse_deadline_to_minutes(deadline: Any) -> int:
    """Parse HH:MM into minutes from midnight (0..1439). Returns -1 if invalid."""
    if isinstance(deadline, (int, float)):
        return int(deadline) if 0 <= deadline <= 1440 else -1
    if not deadline or not isinstance(deadline, str):
        return -1
    s = deadline.strip()
    if not TIME_REGEX.match(s):
        return -1
    parts = s.split(':')
    h = int(parts[0])
    m = int(parts[1])
    return h * 60 + m

def normalize_priority(priority: Any) -> str:
    """Normalize textual or numeric priority into High, Medium, or Low."""
    if isinstance(priority, (int, float)):
        if int(priority) == 3: return 'High'
        if int(priority) == 2: return 'Medium'
        return 'Low'
    if not priority or not isinstance(priority, str):
        return ''
    lower = priority.strip().lower()
    if lower.startswith('high') or lower == '3':
        return 'High'
    if lower.startswith('med') or lower == '2':
        return 'Medium'
    if lower.startswith('low') or lower == '1':
        return 'Low'
    return ''

def validate_parcel(
    parcel: Dict[str, Any],
    existing_parcels: Optional[List[Dict[str, Any]]] = None,
    current_parcel_id: Optional[str] = None
) -> Tuple[bool, List[str], Optional[Dict[str, Any]]]:
    """
    Validate parcel data against requirements:
    - ID non-empty, alphanumeric, unique
    - Weight > 0
    - Value >= 0
    - Priority in [High, Medium, Low]
    - Deadline in HH:MM format
    - Delivery location non-empty
    """
    if existing_parcels is None:
        existing_parcels = []
    
    errors = []
    if not isinstance(parcel, dict):
        return False, ["Parcel data must be a valid dictionary."], None

    # 1. Parcel ID
    raw_id = parcel.get('parcel_id', parcel.get('id', ''))
    clean_id = str(raw_id).strip()
    if not clean_id:
        errors.append("Parcel ID is required and cannot be empty.")
    elif len(clean_id) < 2 or len(clean_id) > 20:
        errors.append("Parcel ID must be between 2 and 20 characters.")
    elif not re.match(r'^[A-Za-z0-9_-]+$', clean_id):
        errors.append("Parcel ID can only contain alphanumeric characters, hyphens, and underscores.")
    else:
        # Check uniqueness
        for p in existing_parcels:
            pid = str(p.get('parcel_id') or p.get('id') or '').strip()
            if current_parcel_id and pid.lower() == str(current_parcel_id).strip().lower():
                continue
            if pid.lower() == clean_id.lower():
                errors.append(f'Parcel ID "{clean_id}" already exists. Each parcel must have a unique ID.')
                break

    # 2. Weight (> 0)
    try:
        raw_weight = float(parcel.get('weight', 0))
        if 'weight' not in parcel or str(parcel.get('weight')).strip() == '':
            errors.append("Weight is required.")
        elif raw_weight <= 0:
            errors.append("Weight must be strictly greater than 0 kg.")
        elif raw_weight > 1000:
            errors.append("Weight exceeds reasonable limits (maximum 1000 kg).")
    except (ValueError, TypeError):
        errors.append("Weight must be a valid positive number.")
        raw_weight = 0

    # 3. Value (>= 0)
    try:
        raw_val = float(parcel.get('value', 0))
        if 'value' not in parcel or str(parcel.get('value')).strip() == '':
            errors.append("Value is required.")
        elif raw_val < 0:
            errors.append("Value must be a non-negative number (>= 0).")
    except (ValueError, TypeError):
        errors.append("Value must be a valid non-negative number.")
        raw_val = 0

    # 4. Priority
    norm_pri = normalize_priority(parcel.get('priority'))
    if not norm_pri:
        errors.append("Priority must be one of: High, Medium, or Low.")

    # 5. Deadline (HH:MM)
    deadline_str = str(parcel.get('deadline', '')).strip()
    mins = parse_deadline_to_minutes(deadline_str)
    if mins == -1:
        errors.append("Deadline must use a consistent 24-hour time format: HH:MM (e.g., 10:30, 14:15).")

    # 6. Delivery Location
    clean_loc = str(parcel.get('delivery_location') or parcel.get('destination') or '').strip()
    if not clean_loc:
        errors.append("Delivery destination is required.")

    if errors:
        return False, errors, None

    clean_parcel = {
        'parcel_id': clean_id,
        'weight': int(raw_weight) if raw_weight.is_integer() else raw_weight,
        'value': int(raw_val) if raw_val.is_integer() else raw_val,
        'deadline': deadline_str,
        'priority': norm_pri,
        'delivery_location': clean_loc
    }
    return True, [], clean_parcel

def compute_parcel_stats(parcels: List[Dict[str, Any]]) -> Dict[str, Any]:
    high_c = sum(1 for p in parcels if normalize_priority(p.get('priority')) == 'High')
    med_c = sum(1 for p in parcels if normalize_priority(p.get('priority')) == 'Medium')
    low_c = sum(1 for p in parcels if normalize_priority(p.get('priority')) == 'Low')
    return {
        'total_count': len(parcels),
        'total_weight': sum(float(p.get('weight', 0)) for p in parcels),
        'total_value': sum(float(p.get('value', 0)) for p in parcels),
        'priority_counts': {
            'High': high_c,
            'Medium': med_c,
            'Low': low_c
        }
    }

def create_parcel(
    data: Dict[str, Any],
    existing_parcels: Optional[List[Dict[str, Any]]] = None,
    current_parcel_id: Optional[str] = None
) -> Dict[str, Any]:
    """Factory helper creating validated parcel or raising ValueError."""
    is_valid, errors, clean = validate_parcel(data, existing_parcels, current_parcel_id)
    if not is_valid:
        raise ValueError(f"Parcel Validation Failed: {' '.join(errors)}")
    return clean

