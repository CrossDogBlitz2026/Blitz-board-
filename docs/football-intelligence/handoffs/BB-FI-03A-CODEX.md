BLITZ BOARD FOOTBALL INTELLIGENCE

BB-FI-03A v1.0.0 — Player perception and causal decision-making

This specification was developed by my separate football intelligence research department. Treat it as a football intelligence engineering requirement, not a request to conduct the same research again.

Your responsibility is to inspect, implement, test and document the required improvements within the existing Blitz Board application.

1. Objective

Improve the intelligence of simulated football players by ensuring their decisions are based on information reasonably available to them.

The simulation engine may know both play calls. Individual players must not automatically know the opponent’s hidden assignments, future movements or decisions.

Distinguish between anticipation based on observable information and inappropriate access to future information.

Preserve all existing working features.

Do not rebuild the engine.

2. Engineering baseline

Previously inspected repository:

* CrossDogBlitz2026/Blitz-board-
* Branch: codex/practice-period-packs
* Commit: 20b149c6b04e50e7a3d39eb5efb87e5d1d11b17c
* Application version: 0.27.0
* Coverage version: 16
* Run-fit version: 11
* Blocking version: 8
* Play version: 6
* Reported automated tests: 459
* Reported formation matchups: 9,672

Verify the actual current development state before proceeding. Preserve subsequent work and follow AGENTS.md and ROADMAP.md.

3. Required football intelligence principles

BB-PER-001 — Player knowledge

A player may know:

* His own assignment and team’s installed rules.
* Public game information.
* Observable offensive and defensive alignments.
* Observable player movement.
* Relevant past observations.
* Scouting tendencies supplied by the coach.
* Communication actually available to that player.

A player must not automatically know:

* The opponent’s play call.
* Whether an opponent has been assigned a run or pass.
* Future opponent route breaks.
* Future blocking assignments.
* Hidden quarterback decisions.
* Exact future ball destinations.
* Unobservable changes in teammate responsibilities.

The engine may retain authoritative world information for executing the play, but this information must not improperly enter player decision logic.

A quarterback may know his own called routes and anticipate receiver landmarks. He must not have perfect knowledge of future defensive reactions or contact.

BB-PER-002 — Position-specific reads

Different players use different keys according to their assigned scheme.

Linebacker examples:

* Near guard.
* Near running back.
* Offensive line movement.
* Backfield action.
* Mesh and ball possession when observable.

Defensive lineman examples:

* Adjacent offensive blocker.
* Block direction.
* Gap responsibility.
* Backfield action.

Cornerback examples:

* Receiver release.
* Receiver movement and leverage.
* Route break.
* Quarterback or other receivers when required by the coverage.

Safety examples:

* Numbered receiver releases.
* Uncapped vertical threats.
* Available coverage help.
* Quarterback movement.
* Assigned run-support responsibility.

These are configurable coaching philosophies, not universal mandatory rules.

Do not require a called blitzer to identify run or pass before executing his existing blitz assignment.

BB-PER-003 — Recognition and reassessment

Support the distinction between:

* Unknown situation.
* Run-like evidence.
* Pass-like evidence.
* Conflicting evidence.
* Tentative commitment.
* Confirmed observable cue.
* Reassessment.
* Recovery.

A pulling guard is evidence of potential run action, not proof of a running play.

Play action, draws, screens, misdirection, double moves and RPOs must be capable of creating legitimate uncertainty.

Allow players to make reasonable initial decisions that prove incorrect.

BB-PER-004 — Prevent hidden-information leakage

Do not allow migrated player decision functions to directly or indirectly access future opponent route samplers, hidden play types, future possession, exact pass destinations or planned opponent assignments.

Distinguish legitimate prediction using observed position and velocity from reading the actual future trajectory.

Check conditional execution and subsystem selection for hidden-information leakage, not merely function arguments.

BB-PER-005 — Observation architecture

Where appropriate for the selected implementation:

1. Capture the relevant simulation state.
2. Generate permitted player observations.
3. Maintain bounded observation history.
4. Identify relevant cues.
5. Apply the player’s selected decision rule.
6. Produce movement intent.
7. Commit decisions.
8. Execute movement using the existing engine.
9. Record diagnostic evidence.

Use immutable observation inputs where practical. Avoid dependencies on defender iteration order.

Keep stable player IDs, deterministic seeds and versioned behavior.

BB-PER-006 — Simulation modes

Teaching mode must execute assignments correctly without granting impossible knowledge.

Realistic mode can eventually introduce recognition errors, reaction differences and recovery limitations.

Diagnostic mode must explain behavior without changing gameplay or consuming different random rolls.

Experiment mode must support controlled comparisons using identical seeds and observations.

Do not undertake a complete implementation of all four modes in this task.

4. Source-level findings to investigate

Inspect these potential information leaks in the existing source.

A. dist/simulation.js

The defensiveGoal function references isRun and branches into run-fit behavior based on the engine’s knowledge.

Investigate whether defenders respond to run intent before observing appropriate football cues.

Around the legacy match logic, there is a future route sample:

snapped.get(matchTarget)(time + .34)

Determine whether this expression is reachable in current default simulations or only legacy behavior.

Do not change historical replay branches.

Also investigate:

* The preset.fake conditional.
* Run-fit initialization based on isRun.
* Coverage and run-flow processing gated by isRun.
* Rush pursuit selecting the actual carrier.
* Green-dog initialization.
* Exact pass destination used by defenders.

B. dist/coverage.js and dist/coverage-reads.js

Determine whether defensive decisions use:

* Opponent authored route length.
* Hidden blocking status.
* Future release information.
* Unobservable teammate assignment changes.

Preserve existing prediction based on observed movement.

Preserve working match coverage, including Palms, Poach, Special, Rip/Liz and Bunch Box.

C. dist/man-coverage.js

Existing recorded movement history is a useful foundation.

Inspect whether blocking status or other flags bypass the intended observation delay.

Preserve effective man-coverage tracking.

D. dist/run-fits.js

Investigate access to:

* context.run.counter
* exchange.pitch
* run.combinations
* exchange.draw
* exchange.end
* read.decided
* Actual carrier identity before observable possession.

Classify each dependency as legitimate world execution, authorized player knowledge, observable inference or potential hidden information.

E. dist/rpo.js

Investigate whether changing context.isRun after an RPO decision causes defenders to recognize the decision before observable quarterback or ball movement.

Preserve existing quarterback give, keep and throw logic.

F. dist/quarterback.js

Preserve legitimate anticipation of the quarterback’s own called routes.

Investigate defender access to pass.targetPoint and other hidden ball information.

A defender may estimate the destination from an observable thrown-ball trajectory, but must not automatically know its exact future endpoint.

5. Implementation scope

First perform a targeted audit of existing player decision dependencies.

Create a record containing:

* Source file and function.
* Information being accessed.
* Whether the information is observable.
* Whether the affected code is current or legacy.
* Whether a problem is reproducible.
* Severity.
* Recommended correction.
* Relevant regression tests.

Prioritize one proven current-path information leak.

Prefer a controlled linebacker run-versus-play-action correction if it can be implemented safely.

Alternatively, correct a smaller reproducible receiver-release or ball-information leak.

Implement a thin reusable observation interface for the selected correction rather than creating a replacement simulation engine.

If correcting the identified issue requires a major architecture rewrite, stop at the audit and reproducible tests. Document the proposed migration before undertaking broader changes.

Do not manufacture a code change if the suspected issue cannot be reproduced.

6. Observation inputs

The selected observation interface should support:

* Stable player ID.
* Own assignment.
* Selected coaching rule.
* Current game situation.
* Permitted current observations.
* Bounded observation history.
* Observed player position and movement.
* Available ball information.
* Observed contact where relevant.
* Cue timestamp.
* Cue availability timestamp.
* Prior player decision state.
* Deterministic randomness where applicable.

Do not pass unrestricted opponent setup objects or future route samplers into migrated player decision functions.

Missing or ambiguous observations must remain unknown rather than being silently replaced with authoritative hidden information.

Full field-of-view, body orientation and realistic visual occlusion are future research subjects. Any simplified visibility model introduced now must be explicitly documented as an assumption.

7. Decision outputs

Record where practical:

* Player ID.
* Current assignment.
* Observed key.
* Evidence supporting the read.
* Inferred situation.
* Decision state.
* Desired movement target.
* Reason for the decision.
* Time of decision.
* Reassessment trigger.
* Assignment exchange, if any.
* Missing or conflicting information.

Separate the player’s intended movement from actual physical execution.

Do not add a complete new diagnostic UI if the existing Film or Run review tools can support the necessary explanation.

8. Testing requirements

Create paired scenarios where relevant observations remain identical until a specific event occurs.

For example, compare an inside-zone run against a play-action pass that begins with the same observable movements.

With identical player state, own assignment, observations, situation and seed, a defender’s decisions must remain identical until permitted information changes.

Use controlled observation-history fixtures when necessary. Do not assume two existing stock animations have identical initial movements without verifying them.

Compare actual decisions, intended movement, responsibilities and timing. Final yardage alone is insufficient.

The following are the proposed acceptance and characterization scenarios. Implement those applicable to the selected pilot, audit the others, and explicitly record any deferred tests.

1. Inside zone versus matching play action: identical initial linebacker decisions.
2. Visible handoff versus QB retention: reassess only after permitted evidence.
3. Counter versus counter play action: same early pulling-guard read.
4. Misdirection versus true backfield flow: follow selected key philosophy.
5. Draw versus dropback: no advance knowledge of the draw.
6. Delayed screen versus ordinary pass: no premature screen pursuit.
7. Inside Zone Bubble RPO: no hidden RPO play-call awareness.
8. Zone-read give versus keep: preserve scrape-exchange assignments.
9. Glance RPO: no defensive reaction solely from an internal run/pass state change.
10. Delayed blitz versus play action: preserve the selected rush timing and triggers.
11. Slant versus go with identical initial stem: same early man-coverage intent.
12. Slant versus slant-and-go: no anticipation of the hidden second break.
13. Trips No. 3 out versus wheel: preserve appropriate safety help.
14. Palms out versus out-and-up: adjust only after observable wheel evidence.
15. Rip/Liz seam versus fast out: distinguish releases from actual cues.
16. Mesh crosser versus sit: no hidden route endpoint awareness.
17. Running back stay-in versus check-release: preserve green-dog confirmation rules.
18. Tight end chip-and-release versus stay-in: no premature assignment abandonment.
19. Identical receiver movement with different hidden authored route lengths: same decisions.
20. Identical observations with different offensive play names or hidden play types: same decisions.
21. Identical QB actions before passes to different receivers: no premature target recognition.
22. Initially identical observed ball trajectories with different eventual destinations: no endpoint oracle.
23. Obscured ball possession at the mesh: permit uncertainty.
24. Conflicting or missing guard and backfield cues: apply the selected policy without fabricating certainty.
25. Delayed observation delivery: prohibit decisions before the cue becomes available.
26. Hidden teammate intent changes: no unexplained assignment exchange.
27. Explicit coach-drawn paths and run-role overrides: preserve intended behavior.
28. Changed defender iteration order: verify migrated decision functions remain deterministic.
29. Diagnostics enabled versus disabled and full-film versus batch simulation: preserve gameplay.
30. Archived replay versions: preserve original film and results.
31. Mirrored high-school hashes: verify equivalent mirrored behavior where appropriate.
32. Missing or invalid observation inputs: handle safely without producing invalid movement.
33. Observed velocity projection versus future-route sampling: permit the former, prohibit the latter.
34. QB anticipation of his own routes versus hidden future defensive rotations: distinguish legitimate planning from impossible knowledge.
35. Positive control: deliberately change an observable key and verify that the player can respond appropriately. A constant-output implementation must fail.
36. Performance and portability: test representative batch simulations, saved replays and staff exports.

Use stable seeds, explicit assignments, relevant player attributes and observable event timestamps.

For every implemented test, identify:

* Expected behavior.
* Prohibited behavior.
* Pass/fail criteria.
* First observable divergence.
* First actual decision divergence.

Do not claim all 36 scenarios pass unless they were actually tested.

9. Regression and compatibility

Preserve:

* Existing application functionality.
* Existing play and player IDs.
* Existing coach overrides.
* Existing match coverage and run fits.
* Existing offensive line and protection logic.
* Existing RPO decisions.
* Historical replay versions.
* Practice scripts.
* Staff exports.
* Workspace backups.
* Seeded behavior.
* Offline functionality.

If new behavior changes recorded simulations, introduce the appropriate replay version gate and update all relevant serialization and playback paths.

Run targeted tests, npm run verify and npm run bench where applicable.

Compare measured results against the current baseline. Investigate meaningful performance regressions.

Keep iPad performance in mind. Avoid excessive allocations, unbounded observation history or unnecessary per-frame diagnostic storage.

10. Research references

The following support the football principles in this specification.

USA Football — Linebacker guard and running-back flow reads:
https://blogs.usafootball.com/blog/5988/here

Jon Svec, defensive coordinator — Triangle read, line and backfield recognition:
https://lbchalktalk.substack.com/p/a-case-for-the-triangle-read

USA Football — Defensive line keys:
https://blogs.usafootball.com/blog/1315/blank

USA Football — Defensive back eye discipline and press technique:
https://blogs.usafootball.com/blog/952/training-the-eyes-of-a-defensive-back-in-press-coverage

Mann et al. — Perceptual-cognitive expertise in sport:
https://pubmed.ncbi.nlm.nih.gov/17968048/

Temporal occlusion and anticipation meta-analysis:
https://pubmed.ncbi.nlm.nih.gov/39102157/

The scientific references support distinctions between anticipation, recognition and response. They do not establish calibrated numerical reaction times for high-school football players.

Do not invent new scientific constants. Document existing thresholds and any new configurable values as modeling assumptions.

11. Completion requirements

Save this specification in docs/football-intelligence/handoffs/BB-FI-03A-CODEX.md.

Update the relevant progress record and engineering documentation.

Report to me in plain English:

1. What the application already handled correctly.
2. Which hidden-information risks were confirmed.
3. Which were only legacy behavior or unproven concerns.
4. What was implemented.
5. What was deliberately preserved.
6. How I can visually verify the improvement.
7. Automated test results.
8. Performance results.
9. Remaining limitations.
10. Current commit and recommended next engineering task.

Distinguish software verification from actual football accuracy.

Do not claim independent coaching validation unless it occurred.

Do not merge, deploy or begin the next intelligence chapter without my authorization.

Complete this as a bounded, tested improvement to the existing application.
