# Technical architecture

Blitz Board is a static browser application. Its deployed files and authored application source are both under dist/. Native ES modules isolate football logic and reusable widgets. There is no build transform between source and what the browser runs.

## Main paths

~~~mermaid
flowchart TD
    A["Board UI"] --> B["Play setup and call libraries"]
    B --> C["Simulation engine"]
    C --> D["Frames, events and outcome"]
    D --> A
    D --> E["Drive or pinned practice film"]
    A --> F["Comparison worker"]
    F --> C
    E --> G["Browser storage and staff export"]
~~~

| Component | Files | Responsibility |
| --- | --- | --- |
| Shell and board | dist/index.html, dist/styles.css, dist/board.js, dist/board-shell.js | Layout, controls, dialogs, interaction state, canvas, transport and workflows. |
| Geometry and input | dist/board-stroke.js, dist/board-viewport.js, dist/film-step.js | Waypoints, scrub and frame stepping, viewport transforms and markers. |
| Stock calls | dist/playbook.js, dist/formation-offense.js, dist/defense-book.js, dist/formation-defense.js, dist/formation-library.js, dist/defense-personnel.js | Known play IDs, formations, positions, patterns, calls and role metadata. |
| Snap and play | dist/simulation.js, dist/situation.js, dist/motion.js, dist/snap-contact.js | Setup, game state, motion, actors, step loop, ball, result and version metadata. |
| Pass decisions | dist/quarterback.js, dist/rpo.js, dist/protection.js, dist/man-coverage.js, dist/coverage.js, dist/coverage-reads.js | Protection, progressions, RPO mesh keys, throwing windows, man tracking, release classification, zone and match. |
| Run decisions | dist/run-fits.js, dist/run-action.js, dist/run-blocking.js, dist/run-lab.js | Front alignment, force and cutback, runner and puller timing, combos and fit comparisons. |
| Experimental run movement | dist/pursuit-motion.js | DOM-free vector step shared by outside-shoulder forecasts and free pursuit in explicit run-fit v12 pins. The run fit selects intent and the engine owns contact and realized displacement. |
| Batch analysis | dist/analysis.js, dist/analysis-worker.js, dist/analysis-jobs.js, dist/game-plan.js, dist/series.js, dist/rep-stats.js | Matched seeds, worker and fallback, opponent look analysis, drive calling and benchmarks. |
| Save and export | dist/call-library.js, dist/call-library-ui.js, dist/practice.js, dist/practice-ui.js, dist/scout-card.js, dist/staff-install.js, dist/playbook-backup.js, dist/download.js | Saved items, portable scripts, pinned replays, scout boards, staff packaging and backup merge. |
| Development | scripts/, tests/, package.json, .github/workflows/checks.yml, .openai/hosting.json | Local serving, structural checks, fixtures, benchmark, CI and current hosting identity. |

## State and data contracts

| Record | Key fields or format | Compatibility |
| --- | --- | --- |
| Setup | offenseCall, defenseCall, eleven players per side, personnel, formation, protection, front/edge, motion, ball spot, hash/profile, down and distance | Stable player and call IDs connect UI, assignments, imports and film. A saved play snapshots actual positions and paths. |
| Player | id, label, role, x/y, speed, kind, path and optional role-specific fields | Defense retains stable slot IDs across packages. The assigned position type can change speed and blocking anchor. Paths drawn under Man carry an optional `drawnManSteps` flag. |
| Replay | setup, seed, coverageVersion, runFitVersion, blockingVersion, playVersion and legacy flags | Preserve the model used to create counted film and pinned practice. The main frame grid runs at 60 Hz. |
| Drive | start, caller, seed, entries, status | Stores play setup and replay metadata for counted or automatically generated snaps. The current drive is a separate browser record. |
| Practice script | id, name, hashProfile, reps with title, cue, setup and optional replay | Editable JSON uses a versioned wrapper. A duplicate has new script and rep IDs and carries the replay metadata. Editing setup or field situation removes the old replay pin. |
| Playbook | ID-keyed offense, defense and matchup entries with optional tags | Load only the chosen side when saving a side-only entry. Matchups carry both sides and situation. Tags travel on library entries in backups. |
| Backup | format blitz-board-backup, v1 library and v2 workspace with draft, drive and drawing grid | Library merge adds missing IDs. Replacing the workspace is opt-in. Restore validates the file and rolls back completed writes if a later browser write fails. |
| Staff install | Standalone HTML with diagrams, cue text and packed film frames | Export represents a copied snapshot. A browser runs the embedded playback and shares the one-card navigation used in the app. |
| Game plan | Named opponent looks, snap counts, situations and references to chosen calls | Completed comparisons share seeds and can become pinned practice reps. A coach can replace an unavailable offensive call across the chart with a call of the same run/pass type. |

[BB-FI-05A](football-intelligence/BB-FI-05A.md) stores a bounded array of frozen schema 1 bindings in replay.manProfiles only for coverageVersion 19. The saved setup supplies the slot, role, assignment and base speed. man-profile.js validates revisions and resolved traits against that setup. Practice, worker jobs and drive restore use the snapshot. A saved drawing or released pin carries no active athlete experiment. The actor’s global speed and slot-based random keys are unchanged. Only eligible ordinary man reads and travel consume the overrides. The review stores at most 16 transitions and a one-second sample per binding. The optional step trace is detached and external. Staff clips receive rendered positions and coach cues without the profile payload.

[BB-FI-06A](football-intelligence/BB-FI-06A.md) uses coverageVersion 18 for new snaps. The installed Rip/Liz hooks share one pre-movement read. In coverage-reads.js, planHooks reserves carries and handoffs before ordinary wall selection. reportHook emits state changes to Coverage and an optional detached onHookExchange callback. The engine keeps a last-state key per installed hook. The callback history is external and never enters saves. Legacy film keeps the prior allocator and event suppression. Existing pin and drive version fields select the model.

[BB-FI-09A](football-intelligence/BB-FI-09A.md) reserves playVersion 9 for the delivered strict QB with one installed H choice. The simulator verifies the stock assignments and geometry before making an immutable landmark plan. Only H’s physical mover uses the braking solution from `dist/mesh-choice.js`. The observation adapter retains ten slots for this plan, passes H only delivered geometry and builds the QB’s branch estimate from four consecutive H positions. The adaptive sampler is withheld even after recognition. The QB gets an independent landmark or a capped linear estimate. One detached review per snap and timed events support Film. Practice pins and drive entries retain v9, saved formations alone have no experiment setting. No new storage or worker protocol.

[BB-FI-08A](football-intelligence/BB-FI-08A.md) adds explicit playVersion 8 in the same replay fields. Only active strict calls allocate the private eight-slot ring in `dist/qb-observations.js`. It takes coordinates after defensive movement, derives velocity by stable ID and holds the own route sampler installed at capture. The pocket gets a read-only calculation on the delivered slot. A frozen copy is made lazily for authorized windows and escape steering. Missing samples stay unknown. The trace and Film rows contain scalar evidence, without ring references or future route functions. Practice and backup validators accept v8. A saved drawing alone has no policy selector. Pins and drive entries carry the version, and staff exports contain the rendered rep. No new storage key, network service or worker protocol.

The [BB-FI-04A pilot](football-intelligence/BB-FI-04A.md) uses explicit playVersion 7 pins and the existing practice, drive and backup fields. Default playVersion 6 keeps hybrid selection. In dist/strict-progression.js, scanStrict requests a single scalar window at a time through the adapter in dist/quarterback.js. Only an authorized pressure outlet can add a second candidate. The engine retains the receiver and physical pass data. The decision trace is optional, detached and unstored. The decision review saves at most one row per normal read plus a successful alert within the five eligible slots. Unsupported calls keep their existing path and report the reason in qbPolicy. The comparison worker continues to simulate ordinary unpinned setups.

The default run-fit version remains 11. Practice and workspace validators also accept explicit v12 pins. The experimental parameters travel on the defender in the saved setup. No extra storage key, RNG or frame payload is required. The optional onPursuit callback receives detached movement data. See [BB-FI-02A](football-intelligence/BB-FI-02A.md).

The browser stores the app’s draft, playbook, drive, practice, opponent plan and grid preference in localStorage. sessionStorage carries the restore notice across an import reload. Tests create synthetic state in memory and portable fixtures. The source repository contains no production data store.

Derived alignment is resolved for the actual offense, hash and personnel. Secondary adjustments and press placement occur before motion, with an optional front check at the snap. The rendered board uses derived setup for previews. Historical film retains its own original setup and reads from recorded frame positions.

### Read-only formation inspection

The Tools command in `board.js` passes the prepared board and existing motion preview, or the film setup, motion, frame zero and replay versions, to `formation-inspection-ui.js`. The DOM-free `inspectFormation` in `formation-inspection.js` validates the roster and positions before projecting a detached report. It reads `coveragePlan`, `matchReceiver`, `runFitPlan` with prepared coordinates, `protectionFront` and `formationIssue` on demand. No simulation, hash remap or saved-state write occurs.

The default stage is snap. The pure API also accepts initial and set. A set requires a sampled hold. An unresolved motion plan alone cannot supply a snap. Only callers with a resolved lineup such as a scout card should pass `preparedSnap: true`. A supplied frame takes precedence over motion endpoints. Frame indices follow the setup’s ordered players. Optional external eligibility evidence applies only to the snap. The report labels current inspection separately from recorded versions. No inspector data enters simulation, worker jobs, storage or replay records. [Evidence](football-intelligence/BB-FI-07A.md)

### Defensive edge profiles

[BB-FI-26A](football-intelligence/BB-FI-26A.md) adds an optional setup field `edgeProfile`. The DOM-free `dist/edge-profile.js` validates a closed schema and resolves a proposed install against the same prepared positions and read defender as Run fits. `edge-profile-ui.js` owns the picker and revision editor. Board writes the resolved `runEdge` and detached snapshot in one undoable operation after confirmation. Manual selection clears provenance. The simulator validates the pair once on entry. All football code continues to use the existing edge setting.

The browser stores up to 32 current custom revisions under `blitz-board-edge-profiles-v1`. Browser-generated ID and revision tokens use independent 64-bit values outside simulation. They supply identity only. A library update checks for intervening edits. Both backup flavors include nonempty custom libraries. Restore retains existing IDs, rejects overflow and uses the existing checked write and rollback path. Historical snapshots remain self-contained even when the library lacks that revision. Practice import does not populate the library. Saved defense swaps bring or clear provenance, offense swaps leave it alone, and comparison defenses with their own rules clear it.

Future conditional rules need a versioned data contract with position, situation, delivered cues, priority, responsibility, authorized actions, transfer conditions, reassessment, release, conflicts and fallback for unknown evidence. Apply the 03A observation boundary, 04A timing and 06A exchange checks. Keep executable code, future samples, private opponent state, recursion and direct movement writes outside that contract. No rule interpreter ships in this slice.

## Execution and performance

Single-snap simulation runs synchronously and can return a complete frame sequence. The field has separate turf and overlay canvases. Pointer editing is drawn through requestAnimationFrame, canvas size follows ResizeObserver, and the backing pixel ratio is capped. Simulation batches request no film frames and normally run in a module Web Worker. The inline fallback yields between work chunks. A replay uses the selected comparison seed when requested.

The main controller still spans rendering, input, transport, storage and screen logic. Extract stable boundaries as a mechanic changes. Useful early seams are play commands, timeline, viewport rendering, and typed validation at import. Keep the current IDs and public setup structures and test parity after each extraction.

## Hosting and future boundaries

The private production Site serves dist/. The development server exists for reproducible local runs and is restricted to loopback. The repository has a minimal package lock with zero dependencies. All simulations and coaching data commands work locally.

For team storage, introduce a versioned repository adapter after settling the client schema. Design around team ID, role, resource ID and a revision on each persisted record. Keep assignment engines independent of identity and billing. Add real server authorization, backups, conflict handling and onboarding before expanding production access. See the roadmap for gates.
