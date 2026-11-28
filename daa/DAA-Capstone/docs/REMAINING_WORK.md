# Mini-Courier Planner — Remaining Work & Action Plan

> **Based on Official Document:** `"Capstone Assignment: Mini-Courier Planner"` (B. Tech DAA Lab Manual, Pages 78–80)  
> **Target Outcome:** 100/100 Marks across all 5 evaluation phases + 100% compliance with LMS/Zosima submission checklist.

---

## 1. Summary of Remaining Work

Although the core algorithms (Merge Sort, 0/1 Knapsack DP, Dijkstra, Nearest-Neighbor TSP, and Benchmarks) are completely implemented and passing 152 automated tests, three critical submission deliverables and two UI usability improvements remain to satisfy the official assignment requirements and eliminate presentation friction:

1. **Jupyter Notebook (`mini_courier_planner.ipynb`):** Explicitly required on Page 80 checklist; currently missing.
2. **Simplified, Clean UI (Remove Video Distractions & Add Direct Visuals):** The user noted that the background video and dense tables make it difficult to easily see and explain what the algorithms are doing. The UI must be stripped of video clutter and given clean, high-contrast, self-explanatory visual flowcards.
3. **Dedicated Console CLI Runner (`main.py`):** Explicitly requested on Page 80 for "Console outputs demonstrating parcel prioritization, capacity optimization, route planning, and final results".
4. **Image Asset Synchronization (`images/`):** Page 80 specifies `images/` for runtime graphs and screenshots in the submission repo; images currently reside in `docs/screenshots/`.
5. **Git Tagging (`v1.0-final-submission`):** Explicitly required for LMS/Zosima submission.

---

## 2. Itemized Action Plan by Assignment Phase

### Task 1: UI Simplification & Visual Flow Enhancement (Phase 5 / General Presentation)
- **Priority:** **HIGH**
- **What Must Be Done:**
  1. Remove ambient video background (`#bg-video-container`, `background1.mp4`, `background2.mp4`) and video control pill from `index.html` and `style.css`. Default to a clean, crisp, high-contrast solid background (`#0B0F19`) that loads instantly and consumes zero GPU resources.
  2. In the Courier Planner (`#sec-courier-planner`), add a clear, visual 4-step summary card showing:
     - Step 1: Input Parcels (12 packages totaling 45.6 kg)
     - Step 2: Prioritized Parcels (Sorted by SLA)
     - Step 3: Selected Cargo (3 packages: P001, P002, P003 fitting 13.5 kg / 15.0 kg capacity, generating ₹2,500 value)
     - Step 4: Final Route (Closed loop: `Depot → C1 → C2 → C3 → Depot`, 20.6 km)
  3. Ensure every table has a summary callout card above it explaining in plain English what the table proves to an examiner.
- **Why Required:** The examiner needs to understand what is happening within 10 seconds of glancing at the screen, without video distraction or hunting through raw data rows.
- **Affected Files:** `index.html`, `style.css`, `app.js`.
- **Testing:** Verify in browser that the page renders cleanly, without video playback, with crisp text and immediate visual clarity.
- **Evidence:** Clean screenshot of the simplified presentation UI.

---

### Task 2: Create Executable Jupyter Notebook `mini_courier_planner.ipynb` (Phase 5 / Submission)
- **Priority:** **HIGH (Explicitly Required on Page 80)**
- **What Must Be Done:**
  Create a single, self-contained, fully executed Jupyter Notebook `mini_courier_planner.ipynb` structured according to the 5 assignment phases:
  - Phase 1: Problem statement, data definitions, and planar graph setup.
  - Phase 2: Python Merge Sort and 0/1 Knapsack DP implementations with printed outputs and DP table display.
  - Phase 3: Python Dijkstra shortest paths and Nearest-Neighbor TSP route generation with printed leg itineraries.
  - Phase 4: High-resolution benchmarking code with matplotlib/ASCII runtime charts.
  - Phase 5: Complete end-to-end pipeline execution with sample output traces.
- **Why Required:** Page 80 explicitly specifies: *"Push the following files to your private GitHub repository: mini_courier_planner.ipynb – Complete implementation"*.
- **Affected Files:** `mini_courier_planner.ipynb`.
- **Testing:** Run all cells in Python/Jupyter to ensure zero errors and clean output display.
- **Evidence:** Executed notebook with saved cell outputs.

---

### Task 3: Create Single-Command CLI Demo Runner `main.py` (Phase 5 / Demonstration)
- **Priority:** **HIGH (Explicitly Required on Page 80)**
- **What Must Be Done:**
  Create a clean Python script `main.py` that can be run with `python main.py` in any terminal without starting a web browser:
  - Formats and prints a clean ASCII terminal presentation of the entire courier planning pipeline.
  - Prints Step 1: Loaded parcel dataset.
  - Prints Step 2: Merge Sort prioritized results.
  - Prints Step 3: 0/1 Knapsack optimal selection and DP table slice.
  - Prints Step 4: Dijkstra shortest path calculations.
  - Prints Step 5: Nearest-Neighbor TSP delivery tour.
  - Prints Step 6: Final Turn-by-Turn Dispatch Manifest.
  - Prints Step 7: Benchmark execution summary.
- **Why Required:** Page 80 explicitly requires: *"Console outputs demonstrating parcel prioritization, capacity optimization, route planning, and final results"*. This provides an instant, fail-safe terminal demonstration for the viva.
- **Affected Files:** `main.py`.
- **Testing:** Execute `python main.py` in PowerShell/bash and verify clean exit code 0 with readable output.
- **Evidence:** Terminal output trace text file.

---

### Task 4: Synchronize Submission Screenshots to `images/` (Phase 5 / Repository Structure)
- **Priority:** **MEDIUM (Explicitly Required on Page 80)**
- **What Must Be Done:**
  Copy all 10 verified application screenshots from `docs/screenshots/` into `images/` to match the exact submission file layout required on Page 80:
  - `images/01_dashboard.png`
  - `images/02_parcels.png`
  - `images/03_sorting.png`
  - `images/04_knapsack_manifest.png`
  - `images/05_knapsack_dp_table.png`
  - `images/06_delivery_graph.png`
  - `images/07_dijkstra_shortest_path.png`
  - `images/08_route_tsp.png`
  - `images/09_courier_pipeline.png`
  - `images/10_performance_benchmarks.png`
- **Why Required:** Page 80 specifies: *"images/ – Runtime graphs, route visualizations and screenshots"*.
- **Affected Files:** `images/` directory.
- **Testing:** Verify all files exist and are readable in `images/`.
- **Evidence:** Directory listing of `images/`.

---

### Task 5: Git Repository Initialization & Tagging `v1.0-final-submission` (Phase 5 / Submission)
- **Priority:** **HIGH (Explicitly Required on Page 80)**
- **What Must Be Done:**
  Initialize Git repository, stage tracked files honoring `.gitignore`, create the initial submission commit, and tag the commit as `v1.0-final-submission`:
  ```bash
  git init
  git add .
  git commit -m "feat: complete Mini-Courier Planner DAA capstone project (Phases 1-5)"
  git tag v1.0-final-submission
  ```
- **Why Required:** Page 80 explicitly instructs: *"Tag the final commit as: v1.0-final-submission. Submit the GitHub repository URL through the LMS/Zosima"*.
- **Affected Files:** `.git` directory.
- **Testing:** Verify `git tag` lists `v1.0-final-submission` and `git status` shows clean working tree.
- **Evidence:** Output of `git log -1` and `git tag`.

---

## 3. Execution Priority & Implementation Order

| Step | Task Name | Expected Time | Impact on Grade |
| :---: | :--- | :---: | :--- |
| **Step 1** | **UI Simplification:** Remove background video; add direct, high-contrast visual flowcards. | ~15 mins | Immediate presentation clarity for student & examiner. |
| **Step 2** | **Console CLI Runner (`main.py`):** Create clean terminal walkthrough script with formatted tables. | ~10 mins | Satisfies Page 80 console output evidence requirement. |
| **Step 3** | **Jupyter Notebook (`mini_courier_planner.ipynb`):** Build complete self-contained notebook. | ~20 mins | Satisfies Page 80 mandatory notebook deliverable. |
| **Step 4** | **Image Asset Sync:** Copy screenshots to `images/`. | ~2 mins | Satisfies Page 80 repository layout requirement. |
| **Step 5** | **Git Tagging:** Initialize Git and tag `v1.0-final-submission`. | ~3 mins | Satisfies LMS/Zosima submission instructions. |

Once these 5 tasks are executed, the project will achieve **100/100 marks** against the official DAA Capstone Assignment rubric.
