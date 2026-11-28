/**
 * MINI COURIER PLANNER — Application Controller & State Engine
 * Design & Analysis of Algorithms Capstone Project
 *
 * Modules Integrated:
 * 1. Background Video Engine (60-FPS Dual Sequential Looping, Single-Active Decoding)
 * 2. 8-Section Tab Navigation Controller with Dynamic Jump Handlers
 * 3. Viva Defense Modal Controller
 * 4. Delivery Road Network SVG Map Inspector
 * 5. Parcel Dataset Management (CSV Fetch, CRUD, Budget Allocation Tracking)
 * 6. Divide-and-Conquer Merge Sort Prioritization Engine
 * 7. 2D Dynamic Programming 0/1 Knapsack Optimizer & Backtracking Renderer
 */

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initVivaModal();
    initNetworkMapInteraction();
    initCourierApp();
});

/* ==========================================================================
   1. Subtle 60-FPS Ambient Background Video Manager
   Loop Sequence: Video 1 -> Video 2 -> Video 1 continuously.
   Only ONE video is actively decoded/played to prevent GPU contention.
   ========================================================================== */
function initBackgroundVideoManager() {
    const v1 = document.getElementById('bg-video-1');
    const v2 = document.getElementById('bg-video-2');
    const btnV1 = document.getElementById('btn-switch-v1');
    const btnV2 = document.getElementById('btn-switch-v2');
    const btnToggle = document.getElementById('btn-video-toggle');
    const btnDim = document.getElementById('btn-dim-toggle');
    const playPauseIcon = document.getElementById('play-pause-icon');

    if (!v1 || !v2) return;

    let currentVidId = 1;
    let isTransitioning = false;

    [v1, v2].forEach(v => {
        v.muted = true;
        v.playsInline = true;
        v.loop = false;
        v.playbackRate = 1.0;
    });

    // Pause v2 initially
    v2.pause();
    v2.currentTime = 0;

    const playVideo = (v) => {
        return v.play().then(() => {
            if (playPauseIcon) playPauseIcon.textContent = 'Pause';
        }).catch(err => {
            console.log('[Video] Autoplay waiting for user gesture:', err.message);
            if (playPauseIcon) playPauseIcon.textContent = 'Play';
        });
    };

    // Play v1 initially
    playVideo(v1);

    // Any first user gesture unlocks video playback if blocked by browser policy
    const userEvents = ['click', 'touchstart', 'keydown'];
    const unlockOnGesture = () => {
        const activeVid = currentVidId === 1 ? v1 : v2;
        if (activeVid.paused) {
            playVideo(activeVid);
        }
        userEvents.forEach(evt => document.removeEventListener(evt, unlockOnGesture));
    };
    userEvents.forEach(evt => document.addEventListener(evt, unlockOnGesture, { once: true, passive: true }));

    // Seamless Crossfade
    function crossfadeTo(targetId) {
        if (isTransitioning || targetId === currentVidId) return;
        isTransitioning = true;

        const fromVid = currentVidId === 1 ? v1 : v2;
        const toVid = targetId === 1 ? v1 : v2;

        toVid.currentTime = 0;
        toVid.play().then(() => {
            toVid.classList.add('active');
            fromVid.classList.remove('active');
            currentVidId = targetId;

            if (btnV1 && btnV2) {
                if (targetId === 1) {
                    btnV1.classList.add('active');
                    btnV2.classList.remove('active');
                } else {
                    btnV2.classList.add('active');
                    btnV1.classList.remove('active');
                }
            }

            setTimeout(() => {
                fromVid.pause();
                isTransitioning = false;
            }, 600);
        }).catch(err => {
            console.warn('[Video] Crossfade error:', err.message);
            isTransitioning = false;
        });
    }

    // Auto-loop pre-trigger: 0.5s before end of video, crossfade to next
    v1.addEventListener('timeupdate', () => {
        if (!isTransitioning && currentVidId === 1 && v1.duration) {
            if (v1.duration - v1.currentTime <= 0.6) {
                crossfadeTo(2);
            }
        }
    });

    v2.addEventListener('timeupdate', () => {
        if (!isTransitioning && currentVidId === 2 && v2.duration) {
            if (v2.duration - v2.currentTime <= 0.6) {
                crossfadeTo(1);
            }
        }
    });

    v1.addEventListener('ended', () => { if (currentVidId === 1) crossfadeTo(2); });
    v2.addEventListener('ended', () => { if (currentVidId === 2) crossfadeTo(1); });

    // Manual Video Switchers
    if (btnV1) {
        btnV1.addEventListener('click', (e) => {
            e.stopPropagation();
            crossfadeTo(1);
        });
    }

    if (btnV2) {
        btnV2.addEventListener('click', (e) => {
            e.stopPropagation();
            crossfadeTo(2);
        });
    }

    if (btnToggle) {
        btnToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const activeVid = currentVidId === 1 ? v1 : v2;
            if (activeVid.paused) {
                playVideo(activeVid);
            } else {
                activeVid.pause();
                if (playPauseIcon) playPauseIcon.textContent = 'Play';
            }
        });
    }

    if (btnDim) {
        btnDim.addEventListener('click', () => {
            const isSolid = document.body.classList.toggle('solid-bg');
            btnDim.classList.toggle('active', isSolid);
            btnDim.textContent = isSolid ? 'Video BG' : 'Solid BG';
        });
    }
}

/* ==========================================================================
   2. Main Navigation Controller (8 Specific Sections)
   ========================================================================== */
function initNavigation() {
    const dashboard = document.getElementById('dashboard-container');
    const navTabs = document.querySelectorAll('.nav-tab');
    const jumpButtons = document.querySelectorAll('.jump-tab-btn');

    if (!dashboard || !navTabs.length) return;

    function activateTab(targetId, updateHash = true) {
        let validTarget = targetId;
        if (!validTarget.startsWith('sec-')) {
            validTarget = 'sec-' + validTarget;
        }

        const targetSection = document.getElementById(validTarget);
        if (!targetSection) {
            validTarget = 'sec-dashboard';
        }

        navTabs.forEach(tab => {
            if (tab.getAttribute('data-target') === validTarget) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });

        dashboard.querySelectorAll('section').forEach(sec => {
            sec.classList.remove('active-tab-section');
        });

        const activeSec = document.getElementById(validTarget);
        if (activeSec) {
            activeSec.classList.add('active-tab-section');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        if (updateHash) {
            const hashVal = validTarget.replace('sec-', '');
            if (window.location.hash.slice(1) !== hashVal) {
                try {
                    history.replaceState(null, '', '#' + hashVal);
                } catch (e) {
                    // Fallback for restricted environments
                }
            }
        }
    }

    navTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetId = tab.getAttribute('data-target');
            activateTab(targetId);
        });
    });

    jumpButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            activateTab(targetId);
        });
    });

    // Hash change listener for browser back/forward or direct links
    window.addEventListener('hashchange', () => {
        const hash = window.location.hash.slice(1);
        if (hash) {
            activateTab(hash, false);
        }
    });

    // Check initial hash on load
    const initialHash = window.location.hash.slice(1);
    if (initialHash && document.getElementById('sec-' + initialHash)) {
        activateTab('sec-' + initialHash, false);
    } else {
        activateTab('sec-dashboard', false);
    }
}

/* ==========================================================================
   3. Viva Defense Modal Controller
   ========================================================================== */
function initVivaModal() {
    const backdrop = document.getElementById('modal-viva-backdrop');
    const openBtn = document.getElementById('btn-open-viva');
    const closeBtn = document.getElementById('btn-close-viva');

    if (!backdrop || !openBtn) return;

    const openModal = () => backdrop.classList.add('open');
    const closeModal = () => backdrop.classList.remove('open');

    openBtn.addEventListener('click', openModal);
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && backdrop.classList.contains('open')) {
            closeModal();
        }
    });
}

/* ==========================================================================
   4. Delivery Road Network SVG Map Inspector
   ========================================================================== */
function initNetworkMapInteraction() {
    const nodeGroups = document.querySelectorAll('.graph-node-group');
    const infoBox = document.getElementById('network-node-info');

    if (!nodeGroups.length || !infoBox) return;

    const nodeDescriptions = {
        'Depot': 'Depot (Origin & Return Hub) — Direct road links: C1 (4.0 km), C2 (2.0 km), C5 (6.0 km).',
        'C1': 'Stop C1 (North Corridor) — Direct road links: Depot (4.0 km), C2 (2.0 km), C4 (2.0 km).',
        'C2': 'Stop C2 (Central Avenue) — Direct road links: Depot (2.0 km), C1 (2.0 km), C3 (3.0 km), C4 (4.0 km).',
        'C3': 'Stop C3 (East Industrial) — Direct road links: C2 (3.0 km), C4 (4.0 km), C5 (3.0 km).',
        'C4': 'Stop C4 (South Residential) — Direct road links: C1 (2.0 km), C2 (4.0 km), C3 (4.0 km), C5 (5.0 km).',
        'C5': 'Stop C5 (Outer Bypass/Ring) — Direct road links: Depot (6.0 km), C3 (3.0 km), C4 (5.0 km).'
    };

    nodeGroups.forEach(node => {
        node.addEventListener('mouseenter', () => {
            const nodeId = node.getAttribute('data-node');
            if (nodeDescriptions[nodeId]) {
                infoBox.textContent = nodeDescriptions[nodeId];
                infoBox.style.color = 'var(--accent-blue)';
            }
        });

        node.addEventListener('mouseleave', () => {
            infoBox.textContent = 'Hover over nodes (Depot, C1–C5) to inspect street connections.';
            infoBox.style.color = 'var(--text-muted)';
        });
    });
}

/* ==========================================================================
   5. Core Courier Application State & Algorithm Integration
   ========================================================================== */
function initCourierApp() {
    const DEFAULT_PARCELS = [
        { parcel_id: 'P001', weight: 5, value: 800, deadline: '10:30', priority: 'High', delivery_location: 'C1' },
        { parcel_id: 'P002', weight: 3, value: 500, deadline: '11:00', priority: 'Medium', delivery_location: 'C2' },
        { parcel_id: 'P003', weight: 7, value: 1200, deadline: '10:15', priority: 'High', delivery_location: 'C3' },
        { parcel_id: 'P004', weight: 4, value: 600, deadline: '12:00', priority: 'Low', delivery_location: 'C1' },
        { parcel_id: 'P005', weight: 2, value: 300, deadline: '10:45', priority: 'Medium', delivery_location: 'C2' },
        { parcel_id: 'P006', weight: 6, value: 950, deadline: '11:30', priority: 'High', delivery_location: 'C4' },
        { parcel_id: 'P007', weight: 1, value: 250, deadline: '09:45', priority: 'Medium', delivery_location: 'C1' },
        { parcel_id: 'P008', weight: 8, value: 1100, deadline: '13:00', priority: 'Low', delivery_location: 'C5' },
        { parcel_id: 'P009', weight: 3, value: 700, deadline: '10:00', priority: 'High', delivery_location: 'C3' },
        { parcel_id: 'P010', weight: 5, value: 850, deadline: '11:15', priority: 'Medium', delivery_location: 'C2' },
        { parcel_id: 'P011', weight: 2, value: 400, deadline: '12:30', priority: 'Low', delivery_location: 'C4' },
        { parcel_id: 'P012', weight: 4, value: 750, deadline: '10:20', priority: 'High', delivery_location: 'C5' }
    ];

    const state = {
        parcels: JSON.parse(JSON.stringify(DEFAULT_PARCELS)),
        vehicleCapacity: 15,
        lastSortResult: null,
        lastKnapsackResult: null,
        selectedParcelIds: new Set(),
        isCustomDataset: false
    };

    let currentEditingParcelId = null;

    // DOM References — Parcels Management
    const parcelsTbody = document.getElementById('parcels-tbody');
    const inputCapacity = document.getElementById('input-vehicle-capacity');
    const badgeCapacityVal = document.getElementById('badge-capacity-val');
    const btnToggleAddForm = document.getElementById('btn-toggle-add-form');
    const addParcelContainer = document.getElementById('add-parcel-container');
    const formAddParcel = document.getElementById('form-add-parcel');
    const parcelAddErrors = document.getElementById('parcel-add-errors');
    const btnResetParcels = document.getElementById('btn-reset-parcels');

    // DOM References — Edit Parcel Modal
    const modalEditParcelBackdrop = document.getElementById('modal-edit-parcel-backdrop');
    const btnCloseEditModal = document.getElementById('btn-close-edit-modal');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    const formEditParcel = document.getElementById('form-edit-parcel');
    const parcelEditErrors = document.getElementById('parcel-edit-errors');
    const editModalSubtitle = document.getElementById('edit-modal-subtitle');
    const editInputPid = document.getElementById('edit-input-pid');
    const editInputPweight = document.getElementById('edit-input-pweight');
    const editInputPvalue = document.getElementById('edit-input-pvalue');
    const editInputPdeadline = document.getElementById('edit-input-pdeadline');
    const editSelectPpriority = document.getElementById('edit-select-ppriority');
    const editSelectPdest = document.getElementById('edit-select-pdest');

    // DOM References — Sorting
    const sortCriteriaSelect = document.getElementById('sort-criteria-select');
    const btnRunSorting = document.getElementById('btn-run-sorting');
    const sortOriginalOrderChips = document.getElementById('sort-original-order-chips');
    const sortSortedOrderChips = document.getElementById('sort-sorted-order-chips');
    const sortCriteriaDescription = document.getElementById('sort-criteria-description');
    const sortExplanationText = document.getElementById('sort-explanation-text');
    const sortComparisonsBadge = document.getElementById('sort-comparisons-badge');
    const tbodyBeforeSorting = document.getElementById('tbody-before-sorting');
    const tbodyAfterSorting = document.getElementById('tbody-after-sorting');
    const badgeBeforeCount = document.getElementById('badge-before-count');
    const badgeAfterCount = document.getElementById('badge-after-count');

    // DOM References — Knapsack Optimizer
    const btnRunKnapsack = document.getElementById('btn-run-knapsack');
    const dpMatrixTable = document.getElementById('dp-matrix-table');
    const dpOptimalValDisplay = document.getElementById('dp-optimal-val-display');
    const parcelDecisionsGrid = document.getElementById('parcel-decisions-grid');
    const badgeKnapsackAvailableParcels = document.getElementById('badge-knapsack-available-parcels');
    const dpTableScaleBadge = document.getElementById('dp-table-scale-badge');
    const tbodyKnapsackSelected = document.getElementById('tbody-knapsack-selected');
    const tbodyKnapsackUnselected = document.getElementById('tbody-knapsack-unselected');
    const badgeSelectedCount = document.getElementById('badge-selected-count');
    const badgeUnselectedCount = document.getElementById('badge-unselected-count');

    // DOM References — Delivery Network Graph & Dijkstra
    const selectDijkstraSource = document.getElementById('select-dijkstra-source');
    const selectDijkstraTarget = document.getElementById('select-dijkstra-target');
    const btnRunDijkstra = document.getElementById('btn-run-dijkstra');
    const btnClearDijkstra = document.getElementById('btn-clear-dijkstra');
    const dijkstraDistDisplay = document.getElementById('dijkstra-dist-display');
    const dijkstraPathChips = document.getElementById('dijkstra-path-chips');
    const dijkstraLegsList = document.getElementById('dijkstra-legs-list');
    const tbodyDijkstraAll = document.getElementById('tbody-dijkstra-all');
    const dijkstraTableBadge = document.getElementById('dijkstra-table-badge');
    const dijkstraResultBadge = document.getElementById('dijkstra-result-badge');

    // DOM References — Route Planner & Nearest-Neighbor TSP
    const selectTspDepot = document.getElementById('select-tsp-depot');
    const tspStopsSelectionContainer = document.getElementById('tsp-stops-selection-container');
    const btnSyncTspParcels = document.getElementById('btn-sync-tsp-parcels');
    const btnSelectAllTsp = document.getElementById('btn-select-all-tsp');
    const btnClearTsp = document.getElementById('btn-clear-tsp');
    const btnRunTsp = document.getElementById('btn-run-tsp');
    const tspSelectionStatus = document.getElementById('tsp-selection-status');
    const tspCircuitBadge = document.getElementById('tsp-circuit-badge');
    const tspMetricDistance = document.getElementById('tsp-metric-distance');
    const tspMetricStops = document.getElementById('tsp-metric-stops');
    const tspMetricCircuit = document.getElementById('tsp-metric-circuit');
    const tspMetricAlgo = document.getElementById('tsp-metric-algo');
    const tspTourChips = document.getElementById('tsp-tour-chips');
    const tbodyTspLegs = document.getElementById('tbody-tsp-legs');

    // Helper: Show & Hide Validation Errors
    function showValidationErrors(container, errors) {
        if (!container) return;
        container.innerHTML = errors.map(err => `<div style="margin-bottom: 2px;">• ${escapeHtml(err)}</div>`).join('');
        container.style.display = 'block';
    }

    function hideValidationErrors(container) {
        if (!container) return;
        container.innerHTML = '';
        container.style.display = 'none';
    }

    // Modal Control: Open and Close Edit Dialog
    function openEditModal(parcel) {
        if (!modalEditParcelBackdrop) return;
        currentEditingParcelId = parcel.parcel_id;
        if (editInputPid) editInputPid.value = parcel.parcel_id;
        if (editInputPweight) editInputPweight.value = parcel.weight;
        if (editInputPvalue) editInputPvalue.value = parcel.value;
        if (editInputPdeadline) editInputPdeadline.value = parcel.deadline;
        if (editSelectPpriority) editSelectPpriority.value = parcel.priority;
        if (editSelectPdest) editSelectPdest.value = parcel.delivery_location;
        if (editModalSubtitle) editModalSubtitle.textContent = `Modify attributes for candidate parcel ${parcel.parcel_id}`;
        hideValidationErrors(parcelEditErrors);
        modalEditParcelBackdrop.classList.add('open');
    }

    function closeEditModal() {
        if (!modalEditParcelBackdrop) return;
        modalEditParcelBackdrop.classList.remove('open');
        currentEditingParcelId = null;
        hideValidationErrors(parcelEditErrors);
    }

    // ----------------------------------------------------
    // Load CSV Dataset (with validation & fallback)
    // ----------------------------------------------------
    function loadSampleCSV() {
        fetch('datasets/sample_parcels.csv')
            .then(res => {
                if (!res.ok) throw new Error('Network error loading CSV');
                return res.text();
            })
            .then(csvText => {
                const lines = csvText.trim().split('\n');
                if (lines.length > 1) {
                    const parsed = [];
                    for (let i = 1; i < lines.length; i++) {
                        const parts = lines[i].split(',').map(s => s.trim());
                        if (parts.length >= 6) {
                            const raw = {
                                parcel_id: parts[0],
                                weight: parseFloat(parts[1]) || 1,
                                value: parseFloat(parts[2]) || 100,
                                deadline: parts[3],
                                priority: parts[4],
                                delivery_location: parts[5]
                            };
                            const v = window.CourierParcel
                                ? window.CourierParcel.validateParcel(raw, parsed, null)
                                : { isValid: true, cleanParcel: raw };
                            if (v.isValid) {
                                parsed.push(v.cleanParcel);
                            }
                        }
                    }
                    if (parsed.length > 0) {
                        state.parcels = parsed;
                        state.isCustomDataset = false;
                        updateAllUI();
                        console.log(`[Dataset] Loaded ${parsed.length} valid parcels from sample_parcels.csv`);
                    }
                }
            })
            .catch(err => {
                console.log('[Dataset] Using embedded default dataset:', err.message);
                state.isCustomDataset = false;
                updateAllUI();
            });
    }

    // ----------------------------------------------------
    // Render Parcels Table
    // ----------------------------------------------------
    function renderParcelsTable() {
        if (!parcelsTbody) return;
        parcelsTbody.innerHTML = '';

        state.parcels.forEach(p => {
            const tr = document.createElement('tr');
            const isSelected = state.selectedParcelIds.has(p.parcel_id);

            let priorityClass = 'tag-med';
            if (p.priority.toLowerCase().startsWith('high')) priorityClass = 'tag-high';
            else if (p.priority.toLowerCase().startsWith('low')) priorityClass = 'tag-low';

            tr.innerHTML = `
                <td><strong class="code-id">${escapeHtml(p.parcel_id)}</strong></td>
                <td style="text-align: right;">${p.weight} kg</td>
                <td class="text-emerald" style="font-weight: 600; text-align: right;">₹${p.value}</td>
                <td><span class="tag tag-slot">${escapeHtml(p.deadline)}</span></td>
                <td><span class="tag ${priorityClass}">${escapeHtml(p.priority)}</span></td>
                <td><span class="tag-loc">${escapeHtml(p.delivery_location)}</span></td>
                <td>
                    ${isSelected
                        ? '<span class="badge-phase badge-complete">Selected</span>'
                        : '<span style="color: var(--text-dim); font-size: 0.78rem;">—</span>'}
                </td>
                <td>
                    ${isSelected
                        ? '<span style="color: var(--accent-emerald); font-size: 0.76rem; font-weight: 600;">Packed in Vehicle</span>'
                        : (state.lastKnapsackResult ? '<span style="color: var(--text-dim); font-size: 0.76rem;">Backlogged</span>' : '<span style="color: var(--text-muted); font-size: 0.76rem;">Ready</span>')}
                </td>
                <td>
                    <div class="table-actions-cell">
                        <button class="btn btn-secondary btn-edit-parcel btn-sm" data-id="${escapeHtml(p.parcel_id)}" type="button" title="Edit Parcel">Edit</button>
                        <button class="btn btn-secondary btn-del-parcel btn-sm" data-id="${escapeHtml(p.parcel_id)}" type="button" style="color: var(--accent-rose);" title="Remove Parcel">✕</button>
                    </div>
                </td>
            `;
            parcelsTbody.appendChild(tr);
        });

        // Edit parcel handlers
        parcelsTbody.querySelectorAll('.btn-edit-parcel').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idToEdit = e.currentTarget.getAttribute('data-id');
                const targetParcel = state.parcels.find(p => p.parcel_id === idToEdit);
                if (targetParcel) {
                    openEditModal(targetParcel);
                }
            });
        });

        // Delete parcel handlers
        parcelsTbody.querySelectorAll('.btn-del-parcel').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idToDelete = e.currentTarget.getAttribute('data-id');
                state.parcels = state.parcels.filter(p => p.parcel_id !== idToDelete);
                state.selectedParcelIds.delete(idToDelete);
                state.isCustomDataset = true;
                updateAllUI();
            });
        });

        // Update candidate demand budget callout
        const totalCandidateWeight = state.parcels.reduce((sum, p) => sum + p.weight, 0);
        const budgetRatioEl = document.getElementById('parcels-budget-ratio');
        const budgetFillEl = document.getElementById('parcels-budget-fill');
        const budgetOverflowEl = document.getElementById('parcels-budget-overflow');

        if (budgetRatioEl && budgetFillEl && budgetOverflowEl) {
            const roundedTotal = Math.round(totalCandidateWeight * 10) / 10;
            const demandPercent = state.vehicleCapacity > 0 ? Math.round((totalCandidateWeight / state.vehicleCapacity) * 100) : 0;
            budgetRatioEl.innerHTML = `Total Candidates: <strong>${roundedTotal} kg</strong> / Vehicle Capacity: <strong>${state.vehicleCapacity} kg</strong> (${demandPercent}% demand)`;

            const fillWidth = totalCandidateWeight > 0 ? Math.min(100, Math.round((state.vehicleCapacity / totalCandidateWeight) * 100)) : 100;
            const overflowWidth = Math.max(0, 100 - fillWidth);

            budgetFillEl.style.width = `${fillWidth}%`;
            budgetOverflowEl.style.width = `${overflowWidth}%`;
        }
    }

    // ----------------------------------------------------
    // Update Dashboard Metric Cards
    // ----------------------------------------------------
    function updateDashboardCards() {
        const totalParcelsEl = document.getElementById('stat-total-parcels');
        const datasetStatusEl = document.getElementById('stat-dataset-status');
        const highPriorityEl = document.getElementById('stat-high-priority');
        const medPriorityEl = document.getElementById('stat-med-priority');
        const lowPriorityEl = document.getElementById('stat-low-priority');
        const sortingMethodEl = document.getElementById('stat-sorting-method');
        const sortingSubEl = document.getElementById('stat-sorting-sub');
        const vehicleCapEl = document.getElementById('stat-vehicle-capacity');
        const selectedParcelsEl = document.getElementById('stat-selected-parcels');
        const selectedParcelsSub = document.getElementById('stat-selected-parcels-sub');
        const totalLoadEl = document.getElementById('stat-total-load');
        const utilizationSub = document.getElementById('stat-utilization-sub');
        const totalValueEl = document.getElementById('stat-total-value');
        const optStatusEl = document.getElementById('stat-opt-status');
        const optStatusSub = document.getElementById('stat-opt-status-sub');

        const stats = window.CourierParcel ? window.CourierParcel.computeParcelStats(state.parcels) : null;

        if (totalParcelsEl) totalParcelsEl.textContent = state.parcels.length;
        if (datasetStatusEl) {
            datasetStatusEl.textContent = state.isCustomDataset
                ? `In-Memory (${state.parcels.length} items)`
                : `sample_parcels.csv (${state.parcels.length} items)`;
        }
        if (highPriorityEl) highPriorityEl.textContent = `High: ${stats ? stats.priorityCounts.High : 0}`;
        if (medPriorityEl) medPriorityEl.textContent = `Med: ${stats ? stats.priorityCounts.Medium : 0}`;
        if (lowPriorityEl) lowPriorityEl.textContent = `Low: ${stats ? stats.priorityCounts.Low : 0}`;

        const criteria = sortCriteriaSelect ? sortCriteriaSelect.value : 'courier_priority';
        if (sortingMethodEl) {
            if (criteria === 'deadline') sortingMethodEl.textContent = 'Deadline Sorting';
            else if (criteria === 'value') sortingMethodEl.textContent = 'Value Sorting';
            else if (criteria === 'weight') sortingMethodEl.textContent = 'Weight Sorting';
            else sortingMethodEl.textContent = 'Priority Sorting';
        }
        if (sortingSubEl) {
            if (criteria === 'deadline') sortingSubEl.textContent = 'Earliest SLA deadline first';
            else if (criteria === 'value') sortingSubEl.textContent = 'Highest commercial value first';
            else if (criteria === 'weight') sortingSubEl.textContent = 'Lowest parcel weight first';
            else sortingSubEl.textContent = 'High > Med > Low SLA';
        }

        if (vehicleCapEl) vehicleCapEl.textContent = `${state.vehicleCapacity} kg`;

        const deliveryLocsEl = document.getElementById('stat-delivery-locations');
        const deliveryLocsSub = document.getElementById('stat-delivery-locations-sub');
        const routeDistEl = document.getElementById('stat-route-distance');
        const routeDistSub = document.getElementById('stat-route-distance-sub');
        const benchInfoEl = document.getElementById('stat-benchmark-info');
        const benchInfoSub = document.getElementById('stat-benchmark-sub');

        if (deliveryLocsEl) deliveryLocsEl.textContent = '6 Nodes';
        if (deliveryLocsSub) deliveryLocsSub.textContent = 'Depot + 5 Customer Zones';

        if (state.lastPipelineResult && state.lastPipelineResult.stage7_manifest) {
            const m = state.lastPipelineResult.stage7_manifest;
            if (routeDistEl) {
                routeDistEl.textContent = `${m.totalRouteDistanceKm.toFixed(1)} km`;
                routeDistEl.style.color = 'var(--accent-blue)';
            }
            if (routeDistSub) routeDistSub.textContent = `Closed circuit (${m.uniqueDeliveryStopsCount} stops)`;
        } else if (state.lastTspResult && state.lastTspResult.totalDistanceKm) {
            if (routeDistEl) {
                routeDistEl.textContent = `${state.lastTspResult.totalDistanceKm.toFixed(1)} km`;
                routeDistEl.style.color = 'var(--accent-blue)';
            }
            if (routeDistSub) routeDistSub.textContent = `TSP circuit (${state.lastTspResult.stopsCount} stops)`;
        } else {
            if (routeDistEl) {
                routeDistEl.textContent = '—';
                routeDistEl.style.color = 'var(--text-muted)';
            }
            if (routeDistSub) routeDistSub.textContent = 'Awaiting planner run';
        }

        if (benchInfoEl) benchInfoEl.textContent = '29 Datapoints';
        if (benchInfoSub) benchInfoSub.textContent = 'High-res time.perf_counter()';

        if (state.lastKnapsackResult) {
            const k = state.lastKnapsackResult;
            if (selectedParcelsEl) {
                selectedParcelsEl.textContent = `${k.selectedParcels.length} parcels`;
                selectedParcelsEl.style.fontSize = '1.35rem';
            }
            if (selectedParcelsSub) {
                selectedParcelsSub.textContent = k.selectedParcels.map(p => p.id).join(', ') || 'None selected';
            }
            if (totalLoadEl) totalLoadEl.textContent = `${k.totalWeight} kg / ${state.vehicleCapacity} kg`;
            if (utilizationSub) utilizationSub.textContent = `Payload: ${k.utilizationPercent}% utilized`;
            if (totalValueEl) totalValueEl.textContent = `₹${k.totalValue.toLocaleString()}`;
            if (optStatusEl) {
                optStatusEl.textContent = 'Optimized';
                optStatusEl.style.color = 'var(--accent-emerald)';
            }
            if (optStatusSub) optStatusSub.textContent = 'Global 0/1 Knapsack Optimal';
        } else {
            if (selectedParcelsEl) {
                selectedParcelsEl.textContent = '—';
                selectedParcelsEl.style.fontSize = '1.65rem';
            }
            if (selectedParcelsSub) selectedParcelsSub.textContent = 'Awaiting knapsack run';
            if (totalLoadEl) totalLoadEl.textContent = `0 kg / ${state.vehicleCapacity} kg`;
            if (utilizationSub) utilizationSub.textContent = 'Utilization: 0%';
            if (totalValueEl) totalValueEl.textContent = '₹0';
            if (optStatusEl) {
                optStatusEl.textContent = 'Ready';
                optStatusEl.style.color = 'var(--accent-amber)';
            }
            if (optStatusSub) optStatusSub.textContent = '0/1 Knapsack ready';
        }
    }

    // ----------------------------------------------------
    // Update Capacity Visualizer Bar
    // ----------------------------------------------------
    function updateCapacityVisualizer() {
        const barLoaded = document.getElementById('cv-bar-loaded');
        const barLoadedText = document.getElementById('cv-bar-loaded-text');
        const headerRatio = document.getElementById('cv-header-ratio');
        const loadedMetric = document.getElementById('cv-loaded-metric');
        const remainingMetric = document.getElementById('cv-remaining-metric');
        const limitMetric = document.getElementById('cv-limit-metric');

        const W = state.vehicleCapacity;
        const loaded = state.lastKnapsackResult ? state.lastKnapsackResult.totalWeight : 0;
        const remaining = Math.max(0, W - loaded);
        const percent = W > 0 ? Math.min(100, Math.round((loaded / W) * 100)) : 0;

        if (barLoaded) barLoaded.style.width = `${percent}%`;
        if (barLoadedText) barLoadedText.textContent = loaded > 0 ? `${loaded} kg` : '';
        if (headerRatio) headerRatio.textContent = `${loaded} kg / ${W} kg (${percent}%)`;
        if (loadedMetric) loadedMetric.textContent = `${loaded} kg`;
        if (remainingMetric) remainingMetric.textContent = `${remaining} kg`;
        if (limitMetric) limitMetric.textContent = `${W} kg`;
    }

    // ----------------------------------------------------
    // Execute Merge Sort Prioritization (Instant)
    // ----------------------------------------------------
    function runParcelSorting() {
        const criteria = sortCriteriaSelect ? sortCriteriaSelect.value : 'courier_priority';
        const sortModule = window.CourierSorting;

        if (!sortModule) {
            console.error('CourierSorting module not loaded!');
            return;
        }

        const result = sortModule.sortParcels(state.parcels, criteria);
        state.lastSortResult = result;

        if (badgeBeforeCount) badgeBeforeCount.textContent = `${state.parcels.length} Parcels`;
        if (badgeAfterCount) badgeAfterCount.textContent = `${result.sortedParcels.length} Ranked`;

        // Render Before Sorting Table (Current dataset input order)
        if (tbodyBeforeSorting) {
            tbodyBeforeSorting.innerHTML = '';
            state.parcels.forEach((p, idx) => {
                const tr = document.createElement('tr');
                let priClass = 'tag-med';
                if (p.priority.toLowerCase().startsWith('high')) priClass = 'tag-high';
                else if (p.priority.toLowerCase().startsWith('low')) priClass = 'tag-low';

                tr.innerHTML = `
                    <td>${idx + 1}</td>
                    <td><strong class="code-id">${escapeHtml(p.parcel_id)}</strong></td>
                    <td><span class="tag ${priClass}">${escapeHtml(p.priority)}</span></td>
                    <td><span class="tag tag-slot">${escapeHtml(p.deadline)}</span></td>
                    <td class="text-emerald">₹${p.value}</td>
                    <td>${p.weight} kg</td>
                `;
                tbodyBeforeSorting.appendChild(tr);
            });
        }

        // Render After Sorting Table with Position Shift Badges
        if (tbodyAfterSorting) {
            tbodyAfterSorting.innerHTML = '';
            result.sortedParcels.forEach((p, idx) => {
                const tr = document.createElement('tr');
                const change = result.positionChanges && result.positionChanges[idx];
                let shiftBadge = '';
                if (change) {
                    if (change.shift > 0) {
                        shiftBadge = `<span class="badge-shift badge-shift-up">${change.shiftLabel}</span>`;
                    } else if (change.shift < 0) {
                        shiftBadge = `<span class="badge-shift badge-shift-down">${change.shiftLabel}</span>`;
                    } else {
                        shiftBadge = `<span class="badge-shift badge-shift-same">= Same</span>`;
                    }
                }

                let priClass = 'tag-med';
                if (p.priority.toLowerCase().startsWith('high')) priClass = 'tag-high';
                else if (p.priority.toLowerCase().startsWith('low')) priClass = 'tag-low';

                tr.innerHTML = `
                    <td><strong style="color: var(--accent-blue);">#${idx + 1}</strong></td>
                    <td><strong class="code-id">${escapeHtml(p.parcel_id || p.id)}</strong></td>
                    <td><span class="tag ${priClass}">${escapeHtml(p.priority)}</span></td>
                    <td><span class="tag tag-slot">${escapeHtml(p.deadline)}</span></td>
                    <td class="text-emerald">₹${p.value}</td>
                    <td>${p.weight} kg</td>
                    <td>${shiftBadge}</td>
                `;
                tbodyAfterSorting.appendChild(tr);
            });
        }

        // Real Comparisons Count Badge
        if (sortComparisonsBadge) {
            sortComparisonsBadge.textContent = `${result.totalComparisons} Comparisons`;
        }

        // Render Activity Flow Chips
        if (sortOriginalOrderChips) {
            sortOriginalOrderChips.innerHTML = result.beforeOrder.map(id => `<span class="parcel-chip">${id}</span>`).join('<span class="af-arrow">→</span>');
        }

        if (sortSortedOrderChips) {
            sortSortedOrderChips.innerHTML = result.afterOrder.map((id, idx) => `<span class="parcel-chip chip-winner">#${idx + 1} ${id}</span>`).join('<span class="af-arrow">→</span>');
        }

        if (sortCriteriaDescription) {
            sortCriteriaDescription.textContent = result.criteriaName;
        }

        if (sortExplanationText) {
            sortExplanationText.innerHTML = `
                <strong>${escapeHtml(result.explanation)}</strong><br>
                <span style="color: var(--text-muted); font-size: 0.72rem;">Tie-breaking rules: ${result.ruleDetails.replace(/\n/g, ' • ')}</span>
            `;
        }

        updateDashboardCards();
    }

    // ----------------------------------------------------
    // Execute 0/1 Knapsack Optimizer (Instant, Deterministic)
    // ----------------------------------------------------
    function runKnapsackOptimizer() {
        const knapsackModule = window.CourierKnapsack;
        if (!knapsackModule) {
            console.error('CourierKnapsack module not loaded!');
            return;
        }

        // Validate vehicle capacity as non-negative
        let capacity = Number(state.vehicleCapacity);
        if (isNaN(capacity) || capacity < 0) {
            capacity = 0;
            state.vehicleCapacity = 0;
            if (inputCapacity) inputCapacity.value = 0;
        }

        const result = knapsackModule.solve01Knapsack(state.parcels, capacity);
        state.lastKnapsackResult = result;

        state.selectedParcelIds = new Set(result.selectedParcels.map(p => p.id));

        if (badgeKnapsackAvailableParcels) {
            badgeKnapsackAvailableParcels.textContent = `${state.parcels.length} Candidate Parcels`;
        }

        if (dpTableScaleBadge) {
            dpTableScaleBadge.textContent = `Weight Unit: ${result.weightUnit} (Scale: ${result.scaleFactor}x)`;
        }

        renderDPMatrixTable(result);
        renderPackingPlanCard(result);
        renderParcelDecisions(result);
        renderKnapsackManifestTables(result);
        renderParcelsTable();
        updateDashboardCards();
        updateCapacityVisualizer();
    }

    // ----------------------------------------------------
    // Render 2D DP Matrix Table
    // ----------------------------------------------------
    function renderDPMatrixTable(solution) {
        if (!dpMatrixTable) return;
        dpMatrixTable.innerHTML = '';

        const dp = solution.dpTable;
        const n = solution.itemCount;
        const W = solution.scaledCapacity !== undefined ? solution.scaledCapacity : solution.capacity;
        const scale = solution.scaleFactor || 1;
        const parcels = solution.parcels;

        const pathCoords = new Set(solution.backtrackingPath ? solution.backtrackingPath.map(p => `${p.i},${p.w}`) : []);

        // Table Header
        const thead = document.createElement('thead');
        const headerTr = document.createElement('tr');

        const cornerTh = document.createElement('th');
        cornerTh.className = 'col-corner';
        cornerTh.textContent = 'Parcel (i) \\ Cap (w)';
        headerTr.appendChild(cornerTh);

        for (let w = 0; w <= W; w++) {
            const th = document.createElement('th');
            const capLabel = solution.columnCapacities && solution.columnCapacities[w] !== undefined
                ? `${solution.columnCapacities[w]} kg`
                : `${(w / scale).toFixed(scale > 1 ? 1 : 0)} kg`;
            th.textContent = capLabel;
            th.title = `Capacity subproblem w = ${capLabel} (discrete unit index ${w})`;
            headerTr.appendChild(th);
        }
        thead.appendChild(headerTr);
        dpMatrixTable.appendChild(thead);

        // Table Body
        const tbody = document.createElement('tbody');

        for (let i = 0; i <= n; i++) {
            const tr = document.createElement('tr');
            const rowLabelTd = document.createElement('td');
            rowLabelTd.className = 'row-label';

            if (i === 0) {
                rowLabelTd.innerHTML = `<strong>i = 0</strong> <span style="font-size: 0.68rem; color: var(--text-muted);">(Base Case: 0 parcels)</span>`;
            } else {
                const item = parcels[i - 1];
                rowLabelTd.innerHTML = `<strong>i = ${i}: ${escapeHtml(item.id)}</strong> <span style="font-size: 0.68rem; color: var(--text-muted);">(${item.weight} kg, ₹${item.value})</span>`;
            }
            tr.appendChild(rowLabelTd);

            for (let w = 0; w <= W; w++) {
                const td = document.createElement('td');
                const val = dp[i] ? dp[i][w] : 0;
                td.textContent = val;

                if (i === n && w === W) {
                    td.classList.add('dp-cell-optimal');
                    td.title = `GLOBAL OPTIMAL VALUE: ₹${val} at DP[${i}][${w}]`;
                } else if (pathCoords.has(`${i},${w}`)) {
                    td.classList.add('dp-cell-path');
                    td.title = `Backtracking path node DP[${i}][${w}] = ₹${val}`;
                } else {
                    td.title = `DP[${i}][${w}] = ₹${val}`;
                }

                tr.appendChild(td);
            }
            tbody.appendChild(tr);
        }

        dpMatrixTable.appendChild(tbody);

        if (dpOptimalValDisplay) {
            dpOptimalValDisplay.textContent = `Optimal Value: ₹${solution.optimalValue.toLocaleString()}`;
        }
    }

    // ----------------------------------------------------
    // Render Selected and Unselected Parcels Manifest Tables
    // ----------------------------------------------------
    function renderKnapsackManifestTables(solution) {
        if (tbodyKnapsackSelected) {
            tbodyKnapsackSelected.innerHTML = '';
            if (!solution.selectedParcels || solution.selectedParcels.length === 0) {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td colspan="6" style="text-align: center; color: var(--text-muted); padding: 1.25rem 0.5rem;">No parcels selected under configured capacity constraint (${solution.capacity} kg).</td>`;
                tbodyKnapsackSelected.appendChild(tr);
            } else {
                solution.selectedParcels.forEach(p => {
                    const tr = document.createElement('tr');
                    let priClass = 'tag-med';
                    const pri = (p.priority || 'Medium').toLowerCase();
                    if (pri.startsWith('high')) priClass = 'tag-high';
                    else if (pri.startsWith('low')) priClass = 'tag-low';

                    tr.innerHTML = `
                        <td><strong class="code-id">${escapeHtml(p.id || p.parcel_id)}</strong></td>
                        <td style="text-align: right; font-weight: 600;">${p.weight} kg</td>
                        <td style="text-align: right; font-weight: 700; color: var(--accent-emerald);">₹${p.value}</td>
                        <td><span class="tag ${priClass}">${escapeHtml(p.priority)}</span></td>
                        <td><span class="tag tag-slot">${escapeHtml(p.deadline)}</span></td>
                        <td><strong>${escapeHtml(p.delivery_location || p.destination)}</strong></td>
                    `;
                    tbodyKnapsackSelected.appendChild(tr);
                });
            }
        }

        if (tbodyKnapsackUnselected) {
            tbodyKnapsackUnselected.innerHTML = '';
            if (!solution.unselectedParcels || solution.unselectedParcels.length === 0) {
                const tr = document.createElement('tr');
                tr.innerHTML = `<td colspan="7" style="text-align: center; color: var(--accent-emerald); padding: 1.25rem 0.5rem;">All candidate parcels packed within vehicle capacity limit.</td>`;
                tbodyKnapsackUnselected.appendChild(tr);
            } else {
                solution.unselectedParcels.forEach(p => {
                    const tr = document.createElement('tr');
                    let priClass = 'tag-med';
                    const pri = (p.priority || 'Medium').toLowerCase();
                    if (pri.startsWith('high')) priClass = 'tag-high';
                    else if (pri.startsWith('low')) priClass = 'tag-low';

                    tr.innerHTML = `
                        <td><strong class="code-id">${escapeHtml(p.id || p.parcel_id)}</strong></td>
                        <td style="text-align: right;">${p.weight} kg</td>
                        <td style="text-align: right; color: var(--text-muted);">₹${p.value}</td>
                        <td><span class="tag ${priClass}">${escapeHtml(p.priority)}</span></td>
                        <td><span class="tag tag-slot">${escapeHtml(p.deadline)}</span></td>
                        <td>${escapeHtml(p.delivery_location || p.destination)}</td>
                        <td style="font-size: 0.72rem; color: var(--text-muted);">${escapeHtml(p.exclusionReason || 'Excluded by optimal capacity tradeoff')}</td>
                    `;
                    tbodyKnapsackUnselected.appendChild(tr);
                });
            }
        }

        if (badgeSelectedCount) {
            badgeSelectedCount.textContent = `${solution.selectedParcels.length} Parcels (${solution.totalWeight} kg, ₹${solution.totalValue})`;
        }
        if (badgeUnselectedCount) {
            badgeUnselectedCount.textContent = `${solution.unselectedParcels.length} Excluded`;
        }
    }

    // ----------------------------------------------------
    // Render Packing Plan Summary Card
    // ----------------------------------------------------
    function renderPackingPlanCard(solution) {
        const capVal = document.getElementById('ppc-cap-val');
        const weightVal = document.getElementById('ppc-weight-val');
        const totalVal = document.getElementById('ppc-total-val');
        const remainVal = document.getElementById('ppc-remain-val');
        const selectedList = document.getElementById('ppc-selected-parcels-list');

        if (capVal) capVal.textContent = `${solution.capacity} kg`;
        if (weightVal) weightVal.textContent = `${solution.totalWeight} kg (${solution.utilizationPercent}%)`;
        if (totalVal) totalVal.textContent = `₹${solution.totalValue.toLocaleString()}`;
        if (remainVal) remainVal.textContent = `${solution.remainingCapacity} kg`;

        if (selectedList) {
            selectedList.innerHTML = '';
            if (solution.selectedParcels.length === 0) {
                selectedList.innerHTML = '<span style="font-size: 0.78rem; color: var(--accent-rose);">No parcels fit within capacity constraint.</span>';
            } else {
                solution.selectedParcels.forEach(p => {
                    const pill = document.createElement('span');
                    pill.className = 'ppc-parcel-pill';
                    pill.innerHTML = `<strong style="color: var(--accent-blue);">${escapeHtml(p.id)}</strong> (${p.weight} kg, ₹${p.value}) → ${escapeHtml(p.delivery_location)}`;
                    selectedList.appendChild(pill);
                });
            }
        }
    }

    // ----------------------------------------------------
    // Render Mathematical Justifications
    // ----------------------------------------------------
    function renderParcelDecisions(solution) {
        if (!parcelDecisionsGrid) return;
        parcelDecisionsGrid.innerHTML = '';

        solution.parcelDecisions.forEach(d => {
            const card = document.createElement('div');
            card.className = `decision-card ${d.selected ? 'selected' : 'excluded'}`;

            card.innerHTML = `
                <div class="dc-header">
                    <span class="dc-id">${escapeHtml(d.parcelId)} (${d.parcel.weight} kg, ₹${d.parcel.value})</span>
                    <span class="dc-badge ${d.selected ? 'selected' : 'excluded'}">${d.decision}</span>
                </div>
                <p class="dc-text">${escapeHtml(d.reason)}</p>
                <div class="dc-math"><code>${escapeHtml(d.subproblemFormula)}</code></div>
            `;
            parcelDecisionsGrid.appendChild(card);
        });
    }

    // ----------------------------------------------------
    // Update All UI Views
    // ----------------------------------------------------
    function updateAllUI() {
        renderParcelsTable();
        updateDashboardCards();
        updateCapacityVisualizer();
        runParcelSorting();
        runKnapsackOptimizer();
    }

    // ----------------------------------------------------
    // Event Listeners Setup
    // ----------------------------------------------------
    if (inputCapacity) {
        const handleCapacityChange = () => {
            const rawVal = inputCapacity.value.trim();
            let val = parseFloat(rawVal);
            if (isNaN(val) || val < 0) {
                val = 0;
                inputCapacity.value = 0;
            } else {
                // Allow non-negative capacity up to reasonable maximum for DP matrix table rendering
                val = Math.min(100, Math.round(val * 10) / 10);
                inputCapacity.value = val;
            }
            state.vehicleCapacity = val;
            if (badgeCapacityVal) badgeCapacityVal.textContent = `${state.vehicleCapacity} kg`;
            runKnapsackOptimizer();
        };

        inputCapacity.addEventListener('change', handleCapacityChange);
        inputCapacity.addEventListener('input', handleCapacityChange);
    }

    if (btnToggleAddForm && addParcelContainer) {
        btnToggleAddForm.addEventListener('click', (e) => {
            e.preventDefault();
            const isHidden = window.getComputedStyle(addParcelContainer).display === 'none';
            addParcelContainer.style.display = isHidden ? 'block' : 'none';
            if (isHidden) {
                hideValidationErrors(parcelAddErrors);
            }
        });
    }

    // Add Parcel Form Submission
    if (formAddParcel) {
        formAddParcel.addEventListener('submit', (e) => {
            e.preventDefault();
            const candidate = {
                parcel_id: document.getElementById('input-pid').value.trim(),
                weight: document.getElementById('input-pweight').value.trim(),
                value: document.getElementById('input-pvalue').value.trim(),
                deadline: document.getElementById('input-pdeadline').value.trim(),
                priority: document.getElementById('select-ppriority').value,
                delivery_location: document.getElementById('select-pdest').value
            };

            const parcelModule = window.CourierParcel;
            let validation = { isValid: true, cleanParcel: candidate, errors: [] };
            if (parcelModule) {
                validation = parcelModule.validateParcel(candidate, state.parcels, null);
            }

            if (!validation.isValid) {
                showValidationErrors(parcelAddErrors, validation.errors);
                return;
            }

            hideValidationErrors(parcelAddErrors);
            state.parcels.push(validation.cleanParcel);
            state.isCustomDataset = true;
            formAddParcel.reset();
            if (addParcelContainer) addParcelContainer.style.display = 'none';
            updateAllUI();
        });
    }

    // Edit Parcel Form Submission
    if (formEditParcel) {
        formEditParcel.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!currentEditingParcelId) return;

            const candidate = {
                parcel_id: currentEditingParcelId,
                weight: editInputPweight ? editInputPweight.value.trim() : 1,
                value: editInputPvalue ? editInputPvalue.value.trim() : 100,
                deadline: editInputPdeadline ? editInputPdeadline.value.trim() : '12:00',
                priority: editSelectPpriority ? editSelectPpriority.value : 'Medium',
                delivery_location: editSelectPdest ? editSelectPdest.value : 'C1'
            };

            const parcelModule = window.CourierParcel;
            let validation = { isValid: true, cleanParcel: candidate, errors: [] };
            if (parcelModule) {
                validation = parcelModule.validateParcel(candidate, state.parcels, currentEditingParcelId);
            }

            if (!validation.isValid) {
                showValidationErrors(parcelEditErrors, validation.errors);
                return;
            }

            hideValidationErrors(parcelEditErrors);
            const idx = state.parcels.findIndex(p => p.parcel_id === currentEditingParcelId);
            if (idx !== -1) {
                state.parcels[idx] = validation.cleanParcel;
                state.isCustomDataset = true;
                closeEditModal();
                updateAllUI();
            }
        });
    }

    // Edit Modal Close Handlers
    if (btnCloseEditModal) {
        btnCloseEditModal.addEventListener('click', closeEditModal);
    }
    if (btnCancelEdit) {
        btnCancelEdit.addEventListener('click', closeEditModal);
    }
    if (modalEditParcelBackdrop) {
        modalEditParcelBackdrop.addEventListener('click', (e) => {
            if (e.target === modalEditParcelBackdrop) closeEditModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modalEditParcelBackdrop && modalEditParcelBackdrop.classList.contains('open')) {
            closeEditModal();
        }
    });

    // Reset to Default CSV Dataset
    if (btnResetParcels) {
        btnResetParcels.addEventListener('click', () => {
            loadSampleCSV();
            state.vehicleCapacity = 15;
            if (inputCapacity) inputCapacity.value = 15;
            if (badgeCapacityVal) badgeCapacityVal.textContent = '15 kg';
        });
    }

    if (btnRunSorting) {
        btnRunSorting.addEventListener('click', () => {
            runParcelSorting();
        });
    }

    if (sortCriteriaSelect) {
        sortCriteriaSelect.addEventListener('change', () => {
            runParcelSorting();
        });
    }

    if (btnRunKnapsack) {
        btnRunKnapsack.addEventListener('click', () => {
            if (inputCapacity) {
                let val = parseFloat(inputCapacity.value);
                if (isNaN(val) || val < 0) val = 0;
                state.vehicleCapacity = Math.min(100, Math.round(val * 10) / 10);
                inputCapacity.value = state.vehicleCapacity;
                if (badgeCapacityVal) badgeCapacityVal.textContent = `${state.vehicleCapacity} kg`;
            }
            runKnapsackOptimizer();
        });
    }

    // =========================================================================
    // SECTION 5 & 6: Delivery Network Graph, Dijkstra & Nearest-Neighbor TSP
    // =========================================================================
    const LOCATION_DESCRIPTIONS = {
        'Depot': 'Central Distribution Hub (Origin)',
        'C1': 'North Commercial Corridor',
        'C2': 'Central Avenue Hub',
        'C3': 'East Industrial District',
        'C4': 'South Residential Zone',
        'C5': 'Outer Ring Bypass'
    };

    function clearGraphHighlights() {
        document.querySelectorAll('.net-edge').forEach(edge => {
            edge.classList.remove('active-path', 'active-tsp', 'dimmed');
        });
        document.querySelectorAll('.graph-node-group').forEach(grp => {
            grp.classList.remove('source-node', 'target-node', 'active-node', 'tsp-stop-node');
        });
    }

    function findEdgeElement(u, v) {
        return document.getElementById(`edge-${u}-${v}`) ||
               document.getElementById(`edge-${v}-${u}`) ||
               document.querySelector(`[data-edge="${u}-${v}"]`) ||
               document.querySelector(`[data-edge="${v}-${u}"]`);
    }

    function highlightPathOnGraph(pathNodes, isTsp = false) {
        clearGraphHighlights();
        if (!pathNodes || pathNodes.length < 1) return;

        const participatingEdges = new Set();
        if (pathNodes.length >= 2) {
            for (let i = 0; i < pathNodes.length - 1; i++) {
                const u = pathNodes[i];
                const v = pathNodes[i + 1];
                const edgeEl = findEdgeElement(u, v);
                if (edgeEl) {
                    participatingEdges.add(edgeEl);
                    edgeEl.classList.add(isTsp ? 'active-tsp' : 'active-path');
                }
            }

            document.querySelectorAll('.net-edge').forEach(edge => {
                if (!participatingEdges.has(edge)) {
                    edge.classList.add('dimmed');
                }
            });
        }

        pathNodes.forEach((nodeId, idx) => {
            const grp = document.getElementById(`node-group-${nodeId}`) ||
                        document.querySelector(`.graph-node-group[data-node="${nodeId}"]`);
            if (!grp) return;
            if (isTsp) {
                if (nodeId === pathNodes[0]) {
                    grp.classList.add('source-node');
                } else {
                    grp.classList.add('tsp-stop-node');
                }
            } else {
                if (idx === 0) {
                    grp.classList.add('source-node');
                } else if (idx === pathNodes.length - 1) {
                    grp.classList.add('target-node');
                } else {
                    grp.classList.add('active-node');
                }
            }
        });
    }

    function runDijkstraCalculation() {
        const graphModule = window.CourierGraph;
        if (!graphModule) return;

        const source = selectDijkstraSource ? selectDijkstraSource.value : 'Depot';
        const target = selectDijkstraTarget ? selectDijkstraTarget.value : 'ALL';
        const net = graphModule.DEFAULT_NETWORK;

        try {
            const dijkstraResult = graphModule.dijkstraShortestPath(net, source);

            // Populate all reachable locations table
            if (tbodyDijkstraAll) {
                tbodyDijkstraAll.innerHTML = '';
                net.nodes.forEach(node => {
                    const tr = document.createElement('tr');
                    const isTarget = (node === target);
                    const isSource = (node === source);
                    const dist = dijkstraResult.distances[node];
                    const isReachable = dist !== Infinity && dist !== undefined;
                    const path = dijkstraResult.paths[node] || [];

                    if (isTarget) {
                        tr.style.background = 'rgba(16, 185, 129, 0.08)';
                        tr.style.outline = '1px solid var(--accent-emerald)';
                    }

                    tr.innerHTML = `
                        <td>
                            <span class="parcel-chip ${isSource ? 'chip-winner' : (isTarget ? 'chip-selected' : '')}" style="font-size: 0.78rem;">
                                ${escapeHtml(node)}
                            </span>
                        </td>
                        <td style="color: var(--text-secondary);">${escapeHtml(LOCATION_DESCRIPTIONS[node] || 'Network Location')}</td>
                        <td style="text-align: right; font-family: var(--font-mono); font-weight: 700; color: ${isReachable ? 'var(--accent-emerald)' : 'var(--accent-rose)'};">
                            ${isReachable ? dist.toFixed(1) + ' km' : '∞ (Unreachable)'}
                        </td>
                        <td style="font-family: var(--font-mono); font-size: 0.76rem; color: var(--text-primary);">
                            ${path.length > 0 ? path.map(p => escapeHtml(p)).join(' → ') : '—'}
                        </td>
                        <td>
                            ${isSource
                                ? '<span class="badge-phase badge-active">Origin Hub</span>'
                                : (isReachable
                                    ? '<span class="badge-phase badge-complete">Optimal Road</span>'
                                    : '<span class="badge-phase badge-planned">Unreachable</span>')}
                        </td>
                    `;
                    tbodyDijkstraAll.appendChild(tr);
                });
            }

            const reachableList = dijkstraResult.reachableNodes || dijkstraResult.reachable || [];
            if (dijkstraTableBadge) {
                dijkstraTableBadge.textContent = `${reachableList.length} Reachable / ${net.nodes.length} Nodes`;
            }

            // Update display card & SVG path
            if (target === 'ALL') {
                if (dijkstraDistDisplay) dijkstraDistDisplay.textContent = 'All Nodes Evaluated';
                if (dijkstraResultBadge) dijkstraResultBadge.textContent = 'Shortest Path Tree';
                if (dijkstraPathChips) {
                    dijkstraPathChips.innerHTML = `<span class="parcel-chip chip-winner">${escapeHtml(source)} (Origin Hub)</span>`;
                }
                if (dijkstraLegsList) {
                    dijkstraLegsList.innerHTML = `<span style="color: var(--text-muted);">Shortest path tree computed to all ${reachableList.length} reachable network vertices. Select a specific destination stop above or click any map node to view turn-by-turn driving directions.</span>`;
                }
                highlightPathOnGraph([source], false);
            } else {
                const singlePathResult = graphModule.getShortestPath(net, source, target);
                if (dijkstraResultBadge) dijkstraResultBadge.textContent = 'Dijkstra Shortest Path';
                if (singlePathResult.isReachable) {
                    if (dijkstraDistDisplay) dijkstraDistDisplay.textContent = `Distance: ${singlePathResult.distance.toFixed(1)} km`;
                    if (dijkstraPathChips) {
                        dijkstraPathChips.innerHTML = singlePathResult.path.map((node, idx) => {
                            const isFirst = idx === 0;
                            const isLast = idx === singlePathResult.path.length - 1;
                            const chipClass = isFirst ? 'chip-winner' : (isLast ? 'chip-selected' : '');
                            const chip = `<span class="parcel-chip ${chipClass}">${escapeHtml(node)}</span>`;
                            return isLast ? chip : `${chip} <span class="af-arrow">→</span>`;
                        }).join(' ');
                    }

                    if (dijkstraLegsList) {
                        if (singlePathResult.legs.length === 0) {
                            dijkstraLegsList.innerHTML = `<div style="color: var(--text-muted); font-size: 0.76rem;">Source and destination are identical (${escapeHtml(source)}). Zero road travel required.</div>`;
                        } else {
                            dijkstraLegsList.innerHTML = `
                                <div style="font-weight: 600; color: var(--accent-emerald); margin-bottom: 0.35rem;">
                                    Optimal Route: ${singlePathResult.path.join(' → ')} (${singlePathResult.distance.toFixed(1)} km)
                                </div>
                                ${singlePathResult.legs.map((leg, idx) => `
                                    <div style="margin-bottom: 0.2rem; display: flex; justify-content: space-between; border-bottom: 1px dashed rgba(100, 116, 139, 0.2); padding-bottom: 0.15rem;">
                                        <span><strong>Leg ${idx + 1}:</strong> ${escapeHtml(leg.from)} → ${escapeHtml(leg.to)}</span>
                                        <span style="font-family: var(--font-mono); font-weight: 700; color: var(--accent-emerald);">${leg.distance.toFixed(1)} km</span>
                                    </div>
                                `).join('')}
                            `;
                        }
                    }

                    highlightPathOnGraph(singlePathResult.path, false);
                } else {
                    if (dijkstraDistDisplay) dijkstraDistDisplay.textContent = 'Distance: ∞';
                    if (dijkstraPathChips) {
                        dijkstraPathChips.innerHTML = `<span style="color: var(--accent-rose); font-size: 0.78rem;">Destination ${escapeHtml(target)} is unreachable from ${escapeHtml(source)}.</span>`;
                    }
                    if (dijkstraLegsList) {
                        dijkstraLegsList.innerHTML = `<span style="color: var(--accent-rose);">No connected road sequence exists in the graph.</span>`;
                    }
                    clearGraphHighlights();
                }
            }
        } catch (err) {
            console.error('Dijkstra calculation error:', err);
            if (dijkstraLegsList) {
                dijkstraLegsList.innerHTML = `<span style="color: var(--accent-rose); font-size: 0.78rem;">Error: ${escapeHtml(err.message)}</span>`;
            }
        }
    }

    function runTSPRouteCalculation() {
        const graphModule = window.CourierGraph;
        if (!graphModule) return;

        const depot = selectTspDepot ? selectTspDepot.value : 'Depot';
        const checkedStops = [];
        document.querySelectorAll('.tsp-stop-checkbox:checked').forEach(cb => {
            checkedStops.push(cb.value);
        });

        const net = graphModule.DEFAULT_NETWORK;

        // Validation against known graph nodes
        const invalidStops = checkedStops.filter(s => !net.nodes.includes(s));
        if (invalidStops.length > 0) {
            if (tspSelectionStatus) {
                tspSelectionStatus.innerHTML = `<span style="color: var(--accent-rose);">Validation Error: Unknown node(s) ${invalidStops.join(', ')} cannot be routed.</span>`;
            }
            return;
        }

        if (checkedStops.length === 0) {
            if (tspMetricDistance) tspMetricDistance.textContent = '0.0 km';
            if (tspMetricStops) tspMetricStops.textContent = '0 Stops';
            if (tspMetricCircuit) tspMetricCircuit.textContent = 'Vehicle Parked';
            if (tspTourChips) {
                tspTourChips.innerHTML = `<span class="parcel-chip chip-winner">${escapeHtml(depot)} (Parked)</span>`;
            }
            if (tbodyTspLegs) {
                tbodyTspLegs.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">No customer delivery stops selected. Check delivery stops above or click "Sync from Knapsack Parcels".</td></tr>`;
            }
            if (tspSelectionStatus) {
                tspSelectionStatus.textContent = '0 stops selected. Vehicle remains parked at Depot.';
            }
            clearGraphHighlights();
            return;
        }

        try {
            const tspResult = graphModule.nearestNeighborTSP(net, depot, checkedStops);

            if (tspMetricDistance) tspMetricDistance.textContent = `${tspResult.totalDistance.toFixed(1)} km`;
            if (tspMetricStops) tspMetricStops.textContent = `${tspResult.deliveryStopsCount} Stops`;
            if (tspMetricCircuit) {
                tspMetricCircuit.textContent = tspResult.isClosedLoop ? 'Closed Loop (Depot Return)' : 'Open Path';
            }
            if (tspMetricAlgo) {
                tspMetricAlgo.textContent = 'NN Heuristic (Greedy)';
            }

            if (tspTourChips) {
                tspTourChips.innerHTML = tspResult.tour.map((node, idx) => {
                    const isFirstOrLast = (node === depot);
                    const chipClass = isFirstOrLast ? 'chip-winner' : 'chip-selected';
                    const isLast = idx === tspResult.tour.length - 1;
                    const chip = `<span class="parcel-chip ${chipClass}">${escapeHtml(node)}</span>`;
                    return isLast ? chip : `${chip} <span class="af-arrow">→</span>`;
                }).join(' ');
            }

            if (tbodyTspLegs) {
                tbodyTspLegs.innerHTML = '';
                tspResult.legs.forEach(leg => {
                    const tr = document.createElement('tr');
                    tr.innerHTML = `
                        <td><strong>#${leg.legNumber}</strong></td>
                        <td>
                            <span class="badge-phase ${leg.from === depot ? 'badge-active' : 'badge-planned'}">
                                ${escapeHtml(leg.from)}
                            </span>
                        </td>
                        <td>
                            <span class="badge-phase ${leg.to === depot ? 'badge-active' : 'badge-planned'}">
                                ${escapeHtml(leg.to)}
                            </span>
                        </td>
                        <td style="text-align: right; font-family: var(--font-mono); font-weight: 700; color: var(--accent-amber);">
                            ${leg.distance.toFixed(1)} km
                        </td>
                        <td style="font-family: var(--font-mono); font-size: 0.76rem; color: var(--text-primary);">
                            <code>${leg.path.join(' → ')}</code>
                        </td>
                        <td style="text-align: right; font-family: var(--font-mono); color: var(--text-secondary);">
                            ${leg.cumulativeDistance.toFixed(1)} km
                        </td>
                    `;
                    tbodyTspLegs.appendChild(tr);
                });
            }

            // Highlight full tour on graph SVG
            const fullTraversedNodes = [];
            tspResult.legs.forEach(leg => {
                if (fullTraversedNodes.length === 0) {
                    fullTraversedNodes.push(...leg.path);
                } else {
                    fullTraversedNodes.push(...leg.path.slice(1));
                }
            });
            highlightPathOnGraph(fullTraversedNodes, true);

            if (tspSelectionStatus) {
                tspSelectionStatus.innerHTML = `<span style="color: var(--accent-emerald);">Route planned: ${tspResult.deliveryStopsCount} stops, total distance ${tspResult.totalDistance.toFixed(1)} km.</span>`;
            }
        } catch (err) {
            console.error('TSP calculation error:', err);
            if (tspSelectionStatus) {
                tspSelectionStatus.innerHTML = `<span style="color: var(--accent-rose);">Error generating route: ${escapeHtml(err.message)}</span>`;
            }
            if (tbodyTspLegs) {
                tbodyTspLegs.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--accent-rose); padding: 1.25rem;">Failed to construct complete tour: ${escapeHtml(err.message)}</td></tr>`;
            }
        }
    }

    function syncStopsFromKnapsack() {
        if (!state.lastKnapsackResult) {
            runKnapsackOptimizer();
        }

        const selected = state.lastKnapsackResult ? state.lastKnapsackResult.selectedParcels : [];
        if (!selected || selected.length === 0) {
            if (tspSelectionStatus) {
                tspSelectionStatus.innerHTML = `<span style="color: var(--accent-amber);">No parcels currently loaded in knapsack vehicle. Run Knapsack first or check stops manually.</span>`;
            }
            return;
        }

        // Extract unique delivery locations from loaded parcels
        const validNodes = (window.CourierGraph && window.CourierGraph.DEFAULT_NETWORK)
            ? window.CourierGraph.DEFAULT_NETWORK.nodes
            : ['C1', 'C2', 'C3', 'C4', 'C5'];

        const loadedStops = new Set();
        selected.forEach(p => {
            const dest = p.delivery_location || p.destination;
            if (dest && validNodes.includes(dest)) {
                loadedStops.add(dest);
            }
        });

        let matchCount = 0;
        document.querySelectorAll('.tsp-stop-checkbox').forEach(cb => {
            const shouldCheck = loadedStops.has(cb.value);
            cb.checked = shouldCheck;
            const parentLabel = cb.closest('.stop-chip-label');
            if (parentLabel) {
                parentLabel.classList.toggle('checked', shouldCheck);
            }
            if (shouldCheck) matchCount++;
        });

        if (tspSelectionStatus) {
            tspSelectionStatus.innerHTML = `<span style="color: var(--accent-blue);">Synced ${matchCount} distinct stop(s) from ${selected.length} loaded parcels.</span>`;
        }

        runTSPRouteCalculation();
    }

    // Graph & Dijkstra Listeners
    if (btnRunDijkstra) {
        btnRunDijkstra.addEventListener('click', () => {
            runDijkstraCalculation();
        });
    }

    if (btnClearDijkstra) {
        btnClearDijkstra.addEventListener('click', () => {
            if (selectDijkstraSource) selectDijkstraSource.value = 'Depot';
            if (selectDijkstraTarget) selectDijkstraTarget.value = 'ALL';
            runDijkstraCalculation();
        });
    }

    if (selectDijkstraSource) {
        selectDijkstraSource.addEventListener('change', () => {
            runDijkstraCalculation();
        });
    }

    if (selectDijkstraTarget) {
        selectDijkstraTarget.addEventListener('change', () => {
            runDijkstraCalculation();
        });
    }

    // Interactive SVG Node Clicking for Delivery Network
    document.querySelectorAll('.graph-node-group').forEach(grp => {
        grp.addEventListener('click', () => {
            const nodeId = grp.getAttribute('data-node');
            if (!nodeId) return;

            if (nodeId === 'Depot') {
                if (selectDijkstraSource) selectDijkstraSource.value = 'Depot';
            } else {
                if (selectDijkstraTarget) selectDijkstraTarget.value = nodeId;
            }
            runDijkstraCalculation();
        });
    });

    // Route Planner & TSP Event Listeners
    if (btnRunTsp) {
        btnRunTsp.addEventListener('click', () => {
            runTSPRouteCalculation();
        });
    }

    if (btnSyncTspParcels) {
        btnSyncTspParcels.addEventListener('click', () => {
            syncStopsFromKnapsack();
        });
    }

    if (btnSelectAllTsp) {
        btnSelectAllTsp.addEventListener('click', () => {
            document.querySelectorAll('.tsp-stop-checkbox').forEach(cb => {
                cb.checked = true;
                const parent = cb.closest('.stop-chip-label');
                if (parent) parent.classList.add('checked');
            });
            if (tspSelectionStatus) {
                const count = document.querySelectorAll('.tsp-stop-checkbox').length;
                tspSelectionStatus.textContent = `${count} customer stops selected for tour optimization.`;
            }
            runTSPRouteCalculation();
        });
    }

    if (btnClearTsp) {
        btnClearTsp.addEventListener('click', () => {
            document.querySelectorAll('.tsp-stop-checkbox').forEach(cb => {
                cb.checked = false;
                const parent = cb.closest('.stop-chip-label');
                if (parent) parent.classList.remove('checked');
            });
            runTSPRouteCalculation();
        });
    }

    document.querySelectorAll('.tsp-stop-checkbox').forEach(cb => {
        cb.addEventListener('change', (e) => {
            const parent = cb.closest('.stop-chip-label');
            if (parent) {
                parent.classList.toggle('checked', cb.checked);
            }
            const checkedCount = document.querySelectorAll('.tsp-stop-checkbox:checked').length;
            if (tspSelectionStatus) {
                tspSelectionStatus.textContent = `${checkedCount} customer stop(s) selected for tour optimization.`;
            }
            runTSPRouteCalculation();
        });
    });

    // =========================================================================
    // 7. Complete Integrated Courier Pipeline Controller
    // =========================================================================
    function initPipelineSection() {
        const btnRunPipeline = document.getElementById('btn-run-complete-pipeline');
        const selectDepot = document.getElementById('pipeline-input-depot');
        const inputCap = document.getElementById('pipeline-input-capacity');
        const selectSort = document.getElementById('pipeline-input-sort');
        const stepperContainer = document.getElementById('pipeline-stepper-container');
        const overallStatus = document.getElementById('pipeline-overall-status');
        const kpiSummary = document.getElementById('pipeline-kpi-summary');
        const manifestSection = document.getElementById('pipeline-manifest-section');
        const breakdownSection = document.getElementById('pipeline-parcels-breakdown-section');
        const tbodyItinerary = document.getElementById('tbody-pipeline-itinerary');
        const tbodyBreakdown = document.getElementById('tbody-pipeline-manifest-parcels');
        const legsCountBadge = document.getElementById('pipeline-legs-count-badge');

        const STAGE_NAMES = [
            'Parcel Ingestion & Validation',
            'SLA Prioritization (Merge Sort)',
            'Payload Optimization (0/1 Knapsack DP)',
            'Delivery Location Deduplication',
            'Shortest Road Paths (Dijkstra Min-Heap)',
            'Route Tour Sequencing (Nearest-Neighbor TSP)',
            'Final Dispatch Manifest Generation'
        ];

        function renderInitialStepper() {
            if (!stepperContainer) return;
            stepperContainer.innerHTML = STAGE_NAMES.map((name, idx) => `
                <div class="step-card step-pending" id="step-card-${idx}">
                    <div class="step-header">
                        <span class="step-title">
                            <span class="step-number-badge">${idx + 1}</span>
                            ${escapeHtml(name)}
                        </span>
                        <span class="step-status-tag status-pending" id="step-tag-${idx}">PENDING</span>
                    </div>
                    <p class="step-message" id="step-msg-${idx}">Stage scheduled in 7-step execution pipeline.</p>
                    <div class="step-meta">
                        <span>Runtime: <strong id="step-time-${idx}">—</strong></span>
                        <span id="step-info-${idx}">Stage ${idx + 1}/7</span>
                    </div>
                </div>
            `).join('');
        }

        renderInitialStepper();

        function executePipeline() {
            if (!window.CourierPipeline) {
                console.error('[Pipeline] CourierPipeline module not loaded.');
                return;
            }

            const depot = selectDepot ? selectDepot.value : 'Depot';
            const capacity = inputCap ? parseFloat(inputCap.value) || 15 : 15;
            const sortCriteria = selectSort ? selectSort.value : 'courier_priority';

            if (overallStatus) {
                overallStatus.textContent = 'Executing 7 Stages...';
                overallStatus.className = 'badge-phase badge-active';
            }

            const pipelineResult = window.CourierPipeline.runCompleteCourierPipeline({
                parcels: state.parcels,
                vehicleCapacity: capacity,
                sortCriteria: sortCriteria,
                depot: depot,
                graph: window.CourierGraph ? window.CourierGraph.DEFAULT_NETWORK : null
            });

            state.lastPipelineResult = pipelineResult;

            // Render live stages
            pipelineResult.stages.forEach((st, idx) => {
                const card = document.getElementById(`step-card-${idx}`);
                const tag = document.getElementById(`step-tag-${idx}`);
                const msg = document.getElementById(`step-msg-${idx}`);
                const timeEl = document.getElementById(`step-time-${idx}`);
                const infoEl = document.getElementById(`step-info-${idx}`);

                if (card) {
                    card.className = `step-card ${st.status === 'SUCCESS' ? 'step-success' : (st.status === 'FAILED' ? 'step-failed' : 'step-pending')}`;
                }
                if (tag) {
                    tag.textContent = st.status;
                    tag.className = `step-status-tag ${st.status === 'SUCCESS' ? 'status-success' : (st.status === 'FAILED' ? 'status-failed' : 'status-pending')}`;
                }
                if (msg) msg.textContent = st.message || 'Stage completed successfully.';
                if (timeEl) timeEl.textContent = `${st.runtimeMs ? st.runtimeMs.toFixed(2) : 0} ms`;
                if (infoEl) infoEl.textContent = st.status === 'SUCCESS' ? 'Verified' : 'Notice';
            });

            if (pipelineResult.success) {
                if (overallStatus) {
                    overallStatus.textContent = `Completed in ${pipelineResult.totalExecutionTimeMs.toFixed(2)} ms`;
                    overallStatus.className = 'badge-phase badge-complete';
                    overallStatus.style.background = '';
                    overallStatus.style.color = '';
                    overallStatus.style.borderColor = '';
                }

                const m = pipelineResult.stage7_manifest;
                const selList = m.selectedParcels || (pipelineResult.stage3_knapsack && pipelineResult.stage3_knapsack.selectedParcels) || [];

                // Sync state with pipeline output
                state.lastKnapsackResult = pipelineResult.stage3_knapsack;
                state.selectedParcelIds = new Set(selList.map(p => p.id || p.parcel_id));
                updateAllUI();

                // Show KPI cards
                if (kpiSummary) {
                    kpiSummary.style.display = 'grid';
                    const kpiParcels = document.getElementById('kpi-pipeline-parcels');
                    const kpiParcelsSub = document.getElementById('kpi-pipeline-parcels-sub');
                    const kpiWeight = document.getElementById('kpi-pipeline-weight');
                    const kpiWeightSub = document.getElementById('kpi-pipeline-weight-sub');
                    const kpiValue = document.getElementById('kpi-pipeline-value');
                    const kpiStops = document.getElementById('kpi-pipeline-stops');
                    const kpiStopsSub = document.getElementById('kpi-pipeline-stops-sub');
                    const kpiDist = document.getElementById('kpi-pipeline-distance');
                    const kpiDistSub = document.getElementById('kpi-pipeline-circuit-sub');
                    const kpiTime = document.getElementById('kpi-pipeline-runtime');

                    if (kpiParcels) kpiParcels.textContent = `${m.selectedParcelsCount} parcels`;
                    if (kpiParcelsSub) kpiParcelsSub.textContent = selList.map(p => p.id || p.parcel_id).join(', ') || 'None';
                    if (kpiWeight) kpiWeight.textContent = `${m.totalSelectedWeight} kg / ${capacity} kg`;
                    if (kpiWeightSub) kpiWeightSub.textContent = `${m.capacityUtilizationPercent}% payload capacity`;
                    if (kpiValue) kpiValue.textContent = `₹${m.totalSelectedValue.toLocaleString()}`;
                    if (kpiStops) kpiStops.textContent = `${m.uniqueDeliveryStopsCount} stops`;
                    if (kpiStopsSub) kpiStopsSub.textContent = m.uniqueDeliveryStops.join(' → ') || 'Depot only';
                    if (kpiDist) kpiDist.textContent = `${m.totalRouteDistanceKm.toFixed(1)} km`;
                    if (kpiDistSub) kpiDistSub.textContent = m.isClosedLoop ? 'Closed-loop circuit (Depot return)' : 'Open tour';
                    if (kpiTime) kpiTime.textContent = `${pipelineResult.totalExecutionTimeMs.toFixed(2)} ms`;
                }

                // Render Itinerary Table
                if (manifestSection && tbodyItinerary) {
                    manifestSection.style.display = 'block';
                    if (legsCountBadge) legsCountBadge.textContent = `${m.itinerary.length} Route Legs`;
                    tbodyItinerary.innerHTML = '';

                    m.itinerary.forEach(leg => {
                        const tr = document.createElement('tr');
                        const isDepotReturn = leg.to === depot;
                        const legDist = Number(leg.legDistance !== undefined ? leg.legDistance : (leg.distance || 0));
                        const cumDist = Number(leg.cumulativeDistanceKm !== undefined ? leg.cumulativeDistanceKm : (leg.cumulativeDistance || 0));
                        const roads = leg.roadNames || leg.roadPath || [];
                        const delivered = leg.parcelsDelivered || leg.deliveredParcels || [];

                        tr.innerHTML = `
                            <td><strong style="font-family: var(--font-mono); color: var(--accent-blue);">Leg ${leg.legIndex || 1}</strong></td>
                            <td><span class="tag-loc">${escapeHtml(leg.from)}</span></td>
                            <td><span class="tag-loc" style="${isDepotReturn ? 'background: #1E3A8A; color: #93C5FD;' : ''}">${escapeHtml(leg.to)}${isDepotReturn ? ' (Depot)' : ''}</span></td>
                            <td style="text-align: right; font-weight: 700; color: var(--text-primary); font-family: var(--font-mono);">${legDist.toFixed(1)} km</td>
                            <td style="text-align: right; color: var(--accent-emerald); font-family: var(--font-mono); font-weight: 600;">${cumDist.toFixed(1)} km</td>
                            <td><div class="road-chips" style="display: flex; gap: 0.35rem; flex-wrap: wrap;">${roads.map(r => `<span class="tag tag-slot">${escapeHtml(r)}</span>`).join('')}</div></td>
                            <td>
                                ${delivered.length > 0
                                    ? delivered.map(p => `<span class="parcel-chip chip-winner" style="margin-right: 4px;">${escapeHtml(p.id)} (₹${p.value})</span>`).join('')
                                    : (isDepotReturn ? '<span style="color: var(--text-muted); font-size: 0.75rem;">Vehicle return to base hub</span>' : '<span style="color: var(--text-dim); font-size: 0.75rem;">Transit stop</span>')}
                            </td>
                        `;
                        tbodyItinerary.appendChild(tr);
                    });
                }

                // Render Parcels Breakdown Table
                if (breakdownSection && tbodyBreakdown) {
                    breakdownSection.style.display = 'block';
                    tbodyBreakdown.innerHTML = '';

                    const decisions = (pipelineResult.stage3_knapsack && (pipelineResult.stage3_knapsack.parcelDecisions || pipelineResult.stage3_knapsack.allParcelsWithDecisions)) || [];
                    decisions.forEach(item => {
                        const p = item.parcel || item;
                        const tr = document.createElement('tr');
                        const pid = item.parcelId || p.id || p.parcel_id || '—';
                        const pweight = p.weight !== undefined ? p.weight : '—';
                        const pval = p.value !== undefined ? p.value : '—';
                        const pdead = p.deadline || '—';
                        const pprio = p.priority || 'Medium';
                        const ploc = p.delivery_location || p.destination || '—';
                        const isSel = item.selected !== undefined ? item.selected : (p.selected || false);
                        const reason = item.reason || p.reason || p.exclusionReason || (isSel ? 'Packed in optimal subset' : 'Backlogged');

                        tr.innerHTML = `
                            <td><strong class="code-id">${escapeHtml(pid)}</strong></td>
                            <td style="text-align: right;">${pweight} kg</td>
                            <td class="text-emerald" style="text-align: right; font-weight: 600;">₹${pval}</td>
                            <td><span class="tag tag-slot">${escapeHtml(pdead)}</span></td>
                            <td><span class="tag ${pprio === 'High' ? 'tag-high' : (pprio === 'Low' ? 'tag-low' : 'tag-med')}">${escapeHtml(pprio)}</span></td>
                            <td><span class="tag-loc">${escapeHtml(ploc)}</span></td>
                            <td>
                                <span class="badge-phase ${isSel ? 'badge-complete' : 'badge-planned'}" style="${!isSel ? 'background: rgba(100,116,139,0.15); color: var(--text-dim);' : ''}">
                                    ${isSel ? 'Packed' : 'Backlogged'}
                                </span>
                            </td>
                            <td style="font-size: 0.74rem; color: var(--text-muted);">${escapeHtml(reason)}</td>
                        `;
                        tbodyBreakdown.appendChild(tr);
                    });
                }
            } else {
                if (overallStatus) {
                    overallStatus.textContent = `Halted at Step ${pipelineResult.haltedAtStep}: ${pipelineResult.errorMessage}`;
                    overallStatus.className = 'badge-phase badge-active';
                    overallStatus.style.background = 'rgba(239, 68, 68, 0.2)';
                    overallStatus.style.color = '#FCA5A5';
                    overallStatus.style.borderColor = 'rgba(239, 68, 68, 0.4)';
                }
            }
        }

        if (btnRunPipeline) {
            btnRunPipeline.addEventListener('click', executePipeline);
        }

        state.runPipeline = executePipeline;
    }

    // =========================================================================
    // 8. Performance Benchmarking & SVG Scalability Charts Controller
    // =========================================================================
    function initBenchmarkSection() {
        const tbodyRecords = document.getElementById('tbody-benchmark-records');
        const badgeRecordsCount = document.getElementById('benchmark-records-count-badge');
        const btnRunBrowser = document.getElementById('btn-run-browser-benchmark');
        const statPoints = document.getElementById('bench-stat-points');

        function renderBenchmarkTable(records) {
            if (!tbodyRecords || !Array.isArray(records)) return;
            tbodyRecords.innerHTML = '';
            if (badgeRecordsCount) badgeRecordsCount.textContent = `${records.length} Records`;
            if (statPoints) statPoints.textContent = `${records.length} Measurements`;

            records.forEach(r => {
                const tr = document.createElement('tr');
                const medianFormatted = r.median_time_ms < 0.01 ? r.median_time_ms.toFixed(4) : r.median_time_ms.toFixed(3);
                const meanFormatted = r.mean_time_ms < 0.01 ? r.mean_time_ms.toFixed(4) : r.mean_time_ms.toFixed(3);
                const minFormatted = r.min_time_ms < 0.01 ? r.min_time_ms.toFixed(4) : r.min_time_ms.toFixed(3);
                const maxFormatted = r.max_time_ms < 0.01 ? r.max_time_ms.toFixed(4) : r.max_time_ms.toFixed(3);

                let catColor = 'var(--accent-blue)';
                if (r.category === 'DP') catColor = 'var(--accent-emerald)';
                else if (r.category === 'Graph') catColor = 'var(--accent-purple)';
                else if (r.category === 'Routing') catColor = 'var(--accent-amber)';
                else if (r.category === 'Integrated Pipeline') catColor = '#EC4899';

                tr.innerHTML = `
                    <td><strong>${escapeHtml(r.algorithm)}</strong></td>
                    <td><span class="tag" style="background: rgba(255,255,255,0.05); color: ${catColor}; border: 1px solid rgba(255,255,255,0.1); font-size: 0.7rem;">${escapeHtml(r.category)}</span></td>
                    <td style="text-align: right; font-family: var(--font-mono); font-weight: 700;">${r.input_size}</td>
                    <td style="font-family: var(--font-mono); font-size: 0.72rem; color: var(--text-muted);">${escapeHtml(r.parameters)}</td>
                    <td style="text-align: right; font-family: var(--font-mono); font-weight: 700; color: var(--accent-emerald);">${medianFormatted} ms</td>
                    <td style="text-align: right; font-family: var(--font-mono); color: var(--text-secondary);">${meanFormatted} ms</td>
                    <td style="text-align: right; font-family: var(--font-mono); font-size: 0.72rem; color: var(--text-muted);">[${minFormatted} - ${maxFormatted}] ms</td>
                    <td><code style="font-size: 0.72rem; color: var(--accent-blue);">${escapeHtml(r.theoretical_complexity)}</code></td>
                `;
                tbodyRecords.appendChild(tr);
            });
        }

        function renderSingleChart(containerId, dataPoints, strokeColor, xLabel, yLabel, xKey) {
            const container = document.getElementById(containerId);
            if (!container || !dataPoints.length) return;

            const W = 360;
            const H = 180;
            const padL = 46;
            const padR = 20;
            const padT = 20;
            const padB = 30;

            const xs = dataPoints.map(d => d[xKey]);
            const ys = dataPoints.map(d => d.median_time_ms);

            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = 0;
            const maxY = Math.max(...ys) * 1.15 || 1;

            const scaleX = val => padL + ((val - minX) / (maxX - minX || 1)) * (W - padL - padR);
            const scaleY = val => (H - padB) - ((val - minY) / (maxY - minY || 1)) * (H - padT - padB);

            const points = dataPoints.map(d => ({
                x: scaleX(d[xKey]),
                y: scaleY(d.median_time_ms),
                data: d
            }));

            const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
            const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${(H - padB)} L ${points[0].x.toFixed(1)} ${(H - padB)} Z`;

            const svg = `
                <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width: 100%; height: 100%;">
                    <!-- Horizontal Grid lines -->
                    <line x1="${padL}" y1="${scaleY(maxY * 0.75)}" x2="${W - padR}" y2="${scaleY(maxY * 0.75)}" class="chart-grid-line"/>
                    <line x1="${padL}" y1="${scaleY(maxY * 0.5)}" x2="${W - padR}" y2="${scaleY(maxY * 0.5)}" class="chart-grid-line"/>
                    <line x1="${padL}" y1="${scaleY(maxY * 0.25)}" x2="${W - padR}" y2="${scaleY(maxY * 0.25)}" class="chart-grid-line"/>
                    
                    <!-- Axes -->
                    <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" class="chart-axis-line"/>
                    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" class="chart-axis-line"/>
                    
                    <!-- Y Axis Ticks -->
                    <text x="${padL - 6}" y="${padT + 4}" class="chart-tick-text" text-anchor="end">${maxY.toFixed(1)}</text>
                    <text x="${padL - 6}" y="${scaleY(maxY * 0.5) + 3}" class="chart-tick-text" text-anchor="end">${(maxY * 0.5).toFixed(1)}</text>
                    <text x="${padL - 6}" y="${H - padB + 3}" class="chart-tick-text" text-anchor="end">0.0</text>
                    
                    <!-- X Axis Ticks -->
                    ${points.map(p => `<text x="${p.x.toFixed(1)}" y="${H - padB + 14}" class="chart-tick-text" text-anchor="middle">${p.data[xKey]}</text>`).join('')}

                    <!-- Area Fill -->
                    <path d="${areaD}" fill="${strokeColor}" class="chart-series-area"/>

                    <!-- Series Line -->
                    <path d="${pathD}" stroke="${strokeColor}" class="chart-series-line"/>

                    <!-- Data dots -->
                    ${points.map(p => `
                        <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="${strokeColor}" stroke="#080D1A" stroke-width="1.5" class="chart-data-dot">
                            <title>${p.data.algorithm} | ${xLabel}: ${p.data[xKey]} | Median: ${p.data.median_time_ms.toFixed(3)} ms</title>
                        </circle>
                    `).join('')}
                </svg>
            `;

            container.innerHTML = svg;
        }

        function renderCharts(records) {
            if (!Array.isArray(records)) return;
            const sortRecords = records.filter(r => r.algorithm === 'Merge Sort');
            renderSingleChart('chart-wrap-sorting', sortRecords, '#3B82F6', 'Items n', 'Time (ms)', 'input_size');

            const knapRecords = records.filter(r => r.algorithm === '0/1 Knapsack DP');
            renderSingleChart('chart-wrap-knapsack', knapRecords, '#10B981', 'Items n', 'Time (ms)', 'input_size');

            const dijkRecords = records.filter(r => r.algorithm === 'Dijkstra Min-Heap');
            renderSingleChart('chart-wrap-dijkstra', dijkRecords, '#8B5CF6', '|V| Vertices', 'Time (ms)', 'input_size');

            const tspRecords = records.filter(r => r.algorithm === 'Nearest-Neighbor TSP');
            renderSingleChart('chart-wrap-tsp', tspRecords, '#F59E0B', 'K Stops', 'Time (ms)', 'input_size');
        }

        // Fetch recorded benchmark results from JSON
        fetch('results/benchmark_results.json')
            .then(res => {
                if (!res.ok) throw new Error('Benchmark JSON file not found');
                return res.json();
            })
            .then(data => {
                renderBenchmarkTable(data.records);
                renderCharts(data.records);
                console.log(`[Benchmarks] Loaded ${data.records.length} empirical records from results/benchmark_results.json`);
            })
            .catch(err => {
                console.warn('[Benchmarks] Could not fetch benchmark JSON, falling back to in-browser generation:', err.message);
                if (window.CourierBenchmark) {
                    const fallbackRecords = window.CourierBenchmark.runFullSuite(2);
                    renderBenchmarkTable(fallbackRecords);
                    renderCharts(fallbackRecords);
                }
            });

        // Live in-browser re-run button
        if (btnRunBrowser) {
            btnRunBrowser.addEventListener('click', () => {
                if (!window.CourierBenchmark) return;
                btnRunBrowser.disabled = true;
                btnRunBrowser.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg>
                    <span>Profiling in Browser...</span>
                `;

                setTimeout(() => {
                    const t0 = performance.now();
                    const browserRecords = window.CourierBenchmark.runFullSuite(3);
                    const elapsed = performance.now() - t0;
                    renderBenchmarkTable(browserRecords);
                    renderCharts(browserRecords);

                    btnRunBrowser.disabled = false;
                    btnRunBrowser.innerHTML = `
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        <span>Benchmarked (${elapsed.toFixed(0)} ms)</span>
                    `;

                    setTimeout(() => {
                        btnRunBrowser.innerHTML = `
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                            <span>Re-run In-Browser Benchmark</span>
                        `;
                    }, 3000);
                }, 50);
            });
        }
    }

    // Initial Load & Route Initializers
    loadSampleCSV();
    runDijkstraCalculation();
    runTSPRouteCalculation();
    initPipelineSection();
    initBenchmarkSection();
}

/**
 * Utility: HTML escape string to prevent XSS
 */
function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
