# BLITZ BOARD FOOTBALL INTELLIGENCE
## BB-FI-08A v1.0.0 — Quarterback Perception, Pressure and Throwing Decisions

This specification was developed by my separate football intelligence research department.

Implement a bounded, carefully tested improvement within the existing Blitz Board application. Do not rebuild the quarterback engine.

## 1. Engineering baseline

Repository: CrossDogBlitz2026/Blitz-board-

Branch: codex/practice-period-packs

Latest inspected repository-reported baseline:

- Application 0.27.0.
- Default coverage 18.
- Experimental athlete-profile coverage 19.
- Default run-fit 11.
- Experimental pursuit 12.
- Blocking 8.
- Default hybrid QB play 6.
- Experimental strict QB play 7.
- 549 passing automated tests.
- 75 static asset checks.
- 9,672 standard formation matchups.

Verify actual HEAD before proceeding.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant intelligence specifications.

BB-FI-26A defensive edge profiles are now software-tested.

IMPORTANT: BB-FI-07A was originally implemented from a truncated specification ending at the Stack item in BB-STR-003. I subsequently received the complete 07A handoff. Reconcile the full specification against the existing implementation, record satisfied and outstanding requirements, and do not unnecessarily redo completed work.

Do not allow that reconciliation to become an uncontrolled expansion of this task.

Preserve existing release gates, historical versions and subsequent development.

## 2. Objective

Improve quarterback intelligence by separating:

- Pre-snap observation.
- Defensive interpretation.
- Post-snap confirmation.
- Receiver progression.
- Conflict-defender reads.
- Throwing-window estimation.
- Perceived pressure.
- Actual physical pressure.
- Commitment.
- Release.
- Execution and outcome.

The quarterback must not automatically know hidden defensive assignments, future defensive movement or the eventual outcome of a throw.

Build on BB-FI-03A causal perception and BB-FI-04A strict progression.

## 3. Permanent football intelligence rules

### BB-QB-001 — Pre-snap defensive interpretation

The quarterback may know:

- His own called play.
- His own progression and installed rules.
- Called protection.
- Public game situation.
- Observed defensive alignment.
- Visible leverage and defender distribution.
- Potential pressure indicators.
- Observed motion responses.

Distinguish zero-high, one-high, two-high, three-high and ambiguous defensive presentations.

A defensive shell is evidence, not proof of actual coverage.

Two-high does not guarantee an absence of pressure.

One-high does not automatically establish Cover 1 or Cover 3.

Do not expose the opponent's defenseCall, actual coverage jobs or hidden future movement to quarterback decision logic.

Preserve the separate passing strength, run strength, field/boundary and protection concepts from BB-FI-07A.

### BB-QB-002 — Coaching philosophies

Eventually support:

1. Pure progression.
2. Pre-snap alert followed by progression.
3. Coverage-based side selection.
4. Conflict-defender or high-low reads.
5. Hybrid progression.

Preserve existing hybrid v6 and strict v7 behavior.

An alert is a specifically authorized opportunity, not unrestricted permission to scan every receiver.

Do not infer exact reading rules from concept names.

Different coaches teach different Stick, Smash, Flood, Mesh and Four Verticals rules.

RPO and option decisions remain separate.

Do not implement all these reading philosophies during this task.

### BB-QB-003 — Causal observations

Use time-stamped available observations.

Distinguish:

- When a defender moves.
- When that movement becomes available to the quarterback.
- When the quarterback evaluates it.
- When he commits to a decision.

Identical available observations, own called assignments, policy state and seed must produce identical decisions until relevant evidence diverges.

Do not use future opponent samples.

Do not use private teammate or opponent intentions as observed facts.

Missing information remains unknown.

A quarterback may anticipate the intended route landmarks of his own called play.

### BB-QB-004 — Throwing-window intelligence

Distinguish:

- Receiver's present position.
- Intended receiving landmark.
- Estimated position at ball arrival.
- Receiver readiness.
- Defender separation.
- Underneath throwing-lane obstruction.
- Observed defender closing motion.
- Boundary space.
- Quarterback launch position.
- Estimated ball travel time.

An open receiver does not guarantee an unobstructed throwing lane.

Do not use actual future defensive positions to evaluate a pass.

Audit whether own-route anticipation incorporates unavailable future opponent-induced changes.

Treat existing expected-completion values as uncalibrated simulation estimates, not empirically validated high-school probabilities.

### BB-QB-005 — Timing and footwork

Coordinate decisions with existing:

- Dropback timing.
- Readiness.
- Progression timing.
- Pocket position.
- Receiver release.
- Pressure.

Do not add a second reaction delay to information already delayed.

Do not claim that marker velocity establishes actual quarterback footwork or body orientation.

Full footwork, throwing mechanics and arm-strength modeling are deferred.

Separate decision commitment from ball release and final outcome.

### BB-QB-006 — Pressure and terminal decisions

Distinguish:

- Pressure shown before the snap.
- Perceived closing pressure.
- Actual physical pressure.
- Actual sack.

The quarterback may know the called protection but must not automatically know:

- Future block expiration.
- Hidden rusher assignment.
- Exact opponent athletic rating.
- Guaranteed future protection pickup.

Use installed hot answers.

Do not automatically make every nearby receiver a hot route.

Preserve actual sack and contact resolution.

A quarterback may be sacked before recognizing the threat. Do not delay the physical sack to accommodate the observation model.

Preserve third-down and fourth-down conversion logic, authorized outlets and existing terminal decisions.

Existing throwaway behavior is not a complete legal adjudication system. Do not claim every modeled throwaway is legally valid.

### BB-QB-007 — Explainable decisions

Record where practical:

- Current reading philosophy.
- Current permitted receiver.
- Relevant observed key.
- Observation tick.
- Availability tick.
- Evaluation tick.
- Estimated throwing lane.
- Estimated separation.
- Pressure evidence.
- Decision.
- Commitment and release.
- Actual result.
- Missing or uncertain evidence.

A correct decision may produce an incomplete pass.

A poor decision may produce a completion.

Grade decisions separately from results.

### BB-QB-008 — Compatibility

Preserve deterministic simulation, stable IDs, historical film, existing replay versions, coach overrides, practice scripts, staff exports, backups, offline operation and worker simulation.

Diagnostic callbacks must not alter gameplay or random-roll consumption.

## 4. Existing source findings

Inspect dist/quarterback.js:

- flightWindow.
- windowCoverage.
- scoutWindows.
- strictPass.
- choosePass.
- breaksOnPass.

flightWindow currently estimates ball arrival using a modeled flight speed of 29 yards per second, iterative own-route sampling and approximately 0.23–1.63-second flight bounds.

These are existing assumptions, not calibrated high-school measurements.

The hybrid window evaluator uses internal defensive assignment information.

The strictPass implementation removes several hidden fields and uses a common modeled defender closing speed of 8.2 yards per second.

However, it still uses live defensive position and velocity, and filters defenders using internal blocked status.

Investigate whether that produces inappropriate knowledge.

Do not declare a behavioral bug solely from source inspection.

Inspect dist/strict-progression.js:

- strictPlan.
- scanStrict.
- observedPocket.
- finishStrict.

Existing strict progression:

- Uses lazy evaluation of permitted receivers.
- Contains cue availability guards.
- Protects against repeated scan ticks.
- Authorizes selected RB hot answers.
- Excludes unsupported shot, action, screen and RPO concepts.

Preserve that scope.

Inspect dist/simulation.js:

- Actual QB pressure detection.
- Actual sack resolution.
- Strict pocket observation.
- Late-play and escape decisions.
- Ball release and outcome handling.

The world resolves actual sacks before voluntary quarterback decisions.

Preserve this ordering.

The existing scramble steering and defender response to actual pass target require separate future perception audits.

Do not migrate them globally during this pilot.

## 5. Initial implementation scope

Implement one optional experimental delivered-observation adapter for the existing strict quarterback policy.

Begin with an existing supported conventional quick-game or dropback concept, preferably Stick, Spacing or Y Cross.

Verify the selected fixture actually activates strict progression.

Do not create a second quarterback engine.

Use an appropriate explicit experimental replay or policy version after checking current HEAD.

Preserve v6 and v7 exactly.

Proposed experimental observation delay:

- Six simulation ticks at 60 Hz.
- Equivalent to 0.10 seconds.
- Optional zero-delay comparison.

This is a synthetic engineering control, not a measured quarterback reaction time.

Capture detached, immutable opponent observation snapshots at a clearly defined simulation phase.

Prefer the existing phase after defensive movement.

Record:

- Stable defender ID.
- Observed position.
- Available past displacement or velocity.
- Observation tick.
- Availability tick.
- Observable contact evidence where genuinely supported.

Pre-snap alignment may be delivered at tick zero.

Do not invent movement velocity before a valid movement sample exists.

Use bounded history with sufficient capacity for the delay and preceding sample.

The QB evaluator must consume only delivered snapshots.

Do not fall back to unrestricted live opponent information when a sample is missing.

Do not treat private blocked, block expiry, nextThreat, match ownership, rush flags or future block state as immediately observed facts.

If contact visibility cannot safely be established, retain the potential defender with an explicit uncertainty treatment, or document and defer the affected path.

Do not claim to model real gaze, visibility or occlusion from simple coordinates.

Reuse existing window scoring and strict progression where possible.

Make voluntary QB pressure and throwing-window decisions consume consistent delivered evidence.

Where migrated, pressure-based escape and late decisions must use the same observation contract.

Preserve actual physical sacks, throwing mechanics and clock deadlines.

If safe integration requires a substantial architecture rewrite, stop at the audit, controlled causal fixtures and documented migration proposal.

Do not manufacture unnecessary code changes.

## 6. Football examples for future policy development

Smash:

- A cornerback sinking under the deep corner route may expose the hitch.
- A cornerback attacking the short route may expose the corner route behind him.
- Safety leverage and the throwing lane can eliminate either option.

Stick:

- A designated conflict defender can widen toward an outside route or squeeze the inside route.
- The exact read depends on the installed route structure and coaching system.

Flood:

- Stretch defenders across multiple depths.
- Respect the deep cap and underneath defender.

Mesh:

- Different man and zone responses require installed receiver and QB rules.
- Do not use hidden coverage labels to select the answer.

Four Verticals:

- Evaluate seam leverage and safety movement.
- Preserve the existing strict-policy shot exclusion.

These are future concept contracts.

Do not implement new conditional read policies in this task.

## 7. Proposed acceptance matrix

The following 40 scenarios are proposed tests and characterization requirements.

Use controlled fixtures, first-and-10 at own 30, both HS hashes and seeds 0 and 27 where applicable.

For causal timing fixtures, introduce an observable cue at tick 20. With six-tick delay, it becomes available at tick 26. The decision may occur at the first permitted scan at or after tick 26.

1. Identical pre-snap observations with different hidden coverage calls: same decisions.
2. One-high versus two-high geometry: distinguish appearance.
3. Safety rotates after snap: reassess only after cue delivery.
4. Three-high or ambiguous shell: no fabricated coverage identification.
5. Hidden man target changes: same observable-prefix decision.
6. Hidden rush or green-dog flag changes: same observable-prefix decision.
7. Hidden opponent speed changes without observable movement change: same estimate.
8. Hidden blocking or future block-expiry flag changes: no premature response.
9. Own-route anticipation: prohibit unavailable future opponent information.
10. Defender enters throwing lane: respond after cue delivery and permitted scan.
11. Open receiver with obstructed lane: distinguish the two conditions.
12. Closing pressure: permit an authorized hot response after cue delivery.
13. Defender moving away: do not infer pressure from a hidden rush flag.
14. Actual sack before observation arrives: physical sack takes priority.
15. Authorized RB hot answer: preserve legitimate response.
16. Unauthorized receiver more open: prohibit off-progression bypass.
17. Receiver in protection or delayed release: preserve readiness restrictions.
18. Missing observation followed by valid observation: safe hold and recovery.
19. Observation-ring wraparound: correct bounded history.
20. Zero versus six ticks: independent timing effect without double delay.
21. Repeated scan or mutated diagnostic copy: no duplicate commitment.
22. Positive control with actual observable change: appropriate later response.
23. Two-high presentation with pressure rotation: no assumption of clean protection.
24. Smash high-low example: characterize future conflict read.
25. Stick defender widens or squeezes: characterize scheme-specific read.
26. Flood concept: preserve existing progression.
27. Mesh against man and zone: preserve causal observations.
28. Four Verticals: preserve strict-policy exclusion.
29. Third-and-long and fourth-and-long: preserve conversion responsibilities.
30. Escape and late pressure: consistent delivered evidence where migrated.
31. Screens, play action and RPO: preserve existing behavior.
32. Historical hybrid v6 and strict v7 film: exact compatibility.
33. Existing coverage, run-fit, athlete-profile and edge-profile pilots: preserve.
34. Mirrored HS hashes: appropriate equivalent behavior.
35. Full-film, headless and worker execution: consistent decisions and results.
36. Practice pins, saved plays, drives, backups and staff exports: preserve compatibility.
37. Identical seeds and reordered profile records: deterministic output.
38. Invalid observation parameters and terminal state: safe behavior, no duplicate throw.
39. Diagnostics and performance: identical gameplay, bounded memory.
40. Positive control where an observed lane improves: respond at the authorized scan even if the actual pass is incomplete.

Tests 1–22 primarily address the selected pilot.

Tests 23–31 characterize or protect broader football mechanics.

Tests 32–40 address compatibility, determinism and verification.

For each applicable test, record initial conditions, assignments, observations, expected behavior, prohibited behavior, first decision divergence and actual result.

Paired fixtures must establish identical available observation prefixes before claiming causal equivalence.

Explicitly identify deferred tests.

Do not claim all 40 tests were executed unless they actually were.

## 8. Regression and performance

Run focused tests, npm run verify and npm run bench where applicable.

Preserve all existing mechanics and historical film.

Compare performance under equivalent conditions.

Investigate median processing-time regressions exceeding 10% as an engineering threshold, not a validated iPad requirement.

Report simulated tick counts, processing cost and memory.

Keep the existing physical iPad, offline Files and measured printing release gates open.

## 9. Owner visual verification

Provide approximately four to six pinned review examples:

A. Existing strict QB versus the experimental delayed-observation policy.

B. Identical pre-snap defensive look followed by safety rotation.

C. An available receiver with a threatened throwing lane.

D. Closing pressure with an authorized hot response.

E. Actual sack before the QB recognizes the threat.

F. A correct decision producing an unsuccessful execution.

Use existing Film and QB reads tools.

Show observation time, availability, current read, decision and result separately.

Do not grade football intelligence solely by completion or yardage.

## 10. Research references

USA Football — Teach your quarterback how to read defenses:

https://blogs.usafootball.com/blog/730/teach-your-quarterback-how-to-read-defenses

Jason Ronquillo, Yelm HS — Pre-snap reads:

https://www.glazierclinics.com/football-coach-resources/easy-to-teach-game-changing-pre-snap-reads-system

Blake Mouser, Tolar HS — Stick concept:

https://www.glazierclinics.com/football-coach-resources/create-havoc-for-the-defense-with-the-3-step-spread-stick-concept

Jarrett Troxler, Massillon Washington HS — Smash concept:

https://www.glazierclinics.com/football-coach-resources/basic-passing-concepts-smash-concept

USA Football — Spacing concept and pre-snap alert:

https://blogs.usafootball.com/blog/7510/detailing-the-spacing-concept

Will Christian, Lebanon HS — Three-high defensive disguise:

https://www.glazierclinics.com/football-coach-resources/the-battle-oreo-shell-3-high-safety-secrets-to-defend-5-wide-spread-offense

USA Football — Four Verticals progression:

https://blogs.usafootball.com/blog/7368/here

USA Football — Quarterback evaluation:

https://blogs.usafootball.com/blog/1292/an-objective-system-for-naming-a-starting-qb

AFCA — Pre- and post-snap RPO:

https://www.afca.com/pre-and-post-snap-rpo/

These sources establish coaching principles and legitimate scheme variants.

They do not establish universal high-school reaction times, calibrated success probabilities or one correct quarterback reading system.

Do not invent those values.

## 11. Completion requirements

Save this specification under:

docs/football-intelligence/handoffs/BB-FI-08A-CODEX.md

Save actual implementation findings under:

docs/football-intelligence/BB-FI-08A.md

Update the intelligence progress record and engineering documentation.

Report:

1. Current branch and commit.
2. Chapter 07A reconciliation.
3. Existing quarterback capabilities.
4. Confirmed or disproven hidden-information problems.
5. Implemented changes.
6. Supported and unsupported scenarios.
7. Scientific and coaching assumptions.
8. Actual tests passed, failed and deferred.
9. Historical replay compatibility.
10. Performance.
11. Owner visual verification instructions.
12. Remaining limitations.
13. Recommended next engineering task.

Distinguish software verification from independent coaching validation.

Do not merge, deploy or begin another chapter without my authorization.

Complete this as one bounded, carefully tested improvement to Blitz Board.

END OF BB-FI-08A SPECIFICATION.