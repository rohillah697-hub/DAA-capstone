/**
 * MINI COURIER PLANNER — Parcel Data Model & Validation Engine
 * Reusable data structure, parsing utilities, and strict validation logic.
 *
 * Fields:
 * - parcel_id: string (unique, non-empty, alphanumeric trimmed)
 * - weight: number (kg, > 0)
 * - value: number (currency ₹, >= 0)
 * - deadline: string (24-hour time "HH:MM", 00:00 - 23:59)
 * - priority: string ("High" | "Medium" | "Low")
 * - delivery_location: string (destination node, e.g. "C1", "C2", ...)
 */

(function (root, factory) {
    if (typeof define === 'function' && define.amd) {
        define([], factory);
    } else if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.CourierParcel = factory();
    }
}(typeof self !== 'undefined' ? self : this, function () {

    const VALID_PRIORITIES = ['High', 'Medium', 'Low'];
    const VALID_LOCATIONS = ['C1', 'C2', 'C3', 'C4', 'C5'];
    const TIME_REGEX = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;

    /**
     * Parse deadline string (HH:MM) into minutes from midnight (0..1439).
     * Returns -1 if invalid.
     */
    function parseDeadlineToMinutes(deadline) {
        if (typeof deadline === 'number') {
            return deadline >= 0 && deadline <= 1440 ? deadline : -1;
        }
        if (!deadline || typeof deadline !== 'string') return -1;
        const trimmed = deadline.trim();
        if (!TIME_REGEX.test(trimmed)) return -1;
        const [hStr, mStr] = trimmed.split(':');
        const h = parseInt(hStr, 10);
        const m = parseInt(mStr, 10);
        return h * 60 + m;
    }

    /**
     * Format minutes from midnight back to standardized "HH:MM"
     */
    function formatMinutesToDeadline(minutes) {
        if (typeof minutes !== 'number' || minutes < 0) return '12:00';
        const h = Math.floor(minutes / 60) % 24;
        const m = minutes % 60;
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    /**
     * Map textual or numeric priority to standard string
     */
    function normalizePriority(priority) {
        if (typeof priority === 'number') {
            if (priority === 3) return 'High';
            if (priority === 2) return 'Medium';
            return 'Low';
        }
        if (!priority || typeof priority !== 'string') return '';
        const lower = priority.trim().toLowerCase();
        if (lower.startsWith('high') || lower === '3') return 'High';
        if (lower.startsWith('med') || lower === '2') return 'Medium';
        if (lower.startsWith('low') || lower === '1') return 'Low';
        return '';
    }

    /**
     * Strict Parcel Validator
     * @param {Object} parcel - Candidate parcel attributes
     * @param {Array} existingParcels - Current parcel pool to check uniqueness
     * @param {string|null} currentParcelId - If editing, ID of the parcel being edited
     * @returns {Object} { isValid: boolean, errors: string[], cleanParcel: Object|null }
     */
    function validateParcel(parcel, existingParcels = [], currentParcelId = null) {
        const errors = [];

        if (!parcel || typeof parcel !== 'object') {
            return {
                isValid: false,
                errors: ['Parcel data must be a valid object.'],
                cleanParcel: null
            };
        }

        // 1. Parcel ID validation
        const rawId = parcel.parcel_id !== undefined ? parcel.parcel_id : parcel.id;
        const cleanId = String(rawId || '').trim();
        if (!cleanId) {
            errors.push('Parcel ID is required and cannot be empty.');
        } else if (cleanId.length < 2 || cleanId.length > 20) {
            errors.push('Parcel ID must be between 2 and 20 characters.');
        } else if (!/^[A-Za-z0-9_-]+$/.test(cleanId)) {
            errors.push('Parcel ID can only contain alphanumeric characters, hyphens, and underscores.');
        } else {
            // Check uniqueness
            const isDuplicate = existingParcels.some(p => {
                const pid = String(p.parcel_id || p.id || '').trim();
                if (currentParcelId && pid.toLowerCase() === String(currentParcelId).trim().toLowerCase()) {
                    return false; // ignore the item currently being edited
                }
                return pid.toLowerCase() === cleanId.toLowerCase();
            });
            if (isDuplicate) {
                errors.push(`Parcel ID "${cleanId}" already exists. Each parcel must have a unique ID.`);
            }
        }

        // 2. Weight validation (> 0)
        const rawWeight = Number(parcel.weight);
        if (parcel.weight === undefined || parcel.weight === null || String(parcel.weight).trim() === '' || isNaN(rawWeight)) {
            errors.push('Weight is required and must be a valid number.');
        } else if (rawWeight <= 0) {
            errors.push('Weight must be strictly greater than 0 kg.');
        } else if (rawWeight > 1000) {
            errors.push('Weight exceeds reasonable delivery vehicle limits (maximum 1000 kg).');
        }

        // 3. Value validation (>= 0)
        const rawValue = Number(parcel.value);
        if (parcel.value === undefined || parcel.value === null || String(parcel.value).trim() === '' || isNaN(rawValue)) {
            errors.push('Value is required and must be a valid number.');
        } else if (rawValue < 0) {
            errors.push('Value must be a non-negative number (>= 0).');
        }

        // 4. Priority validation ('High', 'Medium', 'Low')
        const normPriority = normalizePriority(parcel.priority);
        if (!normPriority) {
            errors.push('Priority must be one of: High, Medium, or Low.');
        }

        // 5. Deadline validation ("HH:MM")
        const deadlineMinutes = parseDeadlineToMinutes(parcel.deadline);
        if (deadlineMinutes === -1) {
            errors.push('Deadline must use a consistent 24-hour time format: HH:MM (e.g., 10:30, 14:15).');
        }

        // 6. Delivery Location validation
        const cleanLocation = String(parcel.delivery_location || parcel.destination || '').trim();
        if (!cleanLocation) {
            errors.push('Delivery destination is required.');
        }

        if (errors.length > 0) {
            return {
                isValid: false,
                errors: errors,
                cleanParcel: null
            };
        }

        // Standardized clean parcel object
        const cleanParcel = {
            parcel_id: cleanId,
            weight: Number(rawWeight),
            value: Number(rawValue),
            deadline: String(parcel.deadline).trim(),
            priority: normPriority,
            delivery_location: cleanLocation
        };

        return {
            isValid: true,
            errors: [],
            cleanParcel: cleanParcel
        };
    }

    /**
     * Factory function to create a validated parcel instance
     */
    function createParcel(data, existingParcels = [], currentId = null) {
        const validation = validateParcel(data, existingParcels, currentId);
        if (!validation.isValid) {
            throw new Error(`Parcel Validation Failed: ${validation.errors.join(' ')}`);
        }
        return validation.cleanParcel;
    }

    /**
     * Compute summary distribution metrics for a list of parcels
     */
    function computeParcelStats(parcels = []) {
        let totalWeight = 0;
        let totalValue = 0;
        let highCount = 0;
        let medCount = 0;
        let lowCount = 0;

        parcels.forEach(p => {
            totalWeight += Number(p.weight) || 0;
            totalValue += Number(p.value) || 0;
            const pri = normalizePriority(p.priority);
            if (pri === 'High') highCount++;
            else if (pri === 'Medium') medCount++;
            else if (pri === 'Low') lowCount++;
        });

        return {
            totalCount: parcels.length,
            totalWeight: Math.round(totalWeight * 100) / 100,
            totalValue: Math.round(totalValue * 100) / 100,
            priorityCounts: {
                High: highCount,
                Medium: medCount,
                Low: lowCount
            }
        };
    }

    return {
        VALID_PRIORITIES,
        VALID_LOCATIONS,
        parseDeadlineToMinutes,
        formatMinutesToDeadline,
        normalizePriority,
        validateParcel,
        createParcel,
        computeParcelStats
    };
}));
