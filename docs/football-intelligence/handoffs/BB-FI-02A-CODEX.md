BLITZ BOARD FOOTBALL INTELLIGENCE

BB-FI-02A v1.0.0 — Player Movement and Biomechanics

This specification was developed by my separate football intelligence research department.

Implement the requirements within the existing Blitz Board application. Do not rebuild the application or repeat the completed football research.

1. Objective

Improve physical movement realism by separating what a player decides to do from what the player can physically execute.

A correct football decision must not automatically guarantee successful execution.

Players must have realistic limitations involving:

* Maximum running speed.
* Acceleration.
* Deceleration.
* Existing velocity.
* Momentum.
* Directional changes.
* Body orientation.
* Footwork.
* Balance.
* Recovery after contact or incorrect movement.

Preserve existing football assignments, coaching controls and application functionality.

2. Existing engineering baseline

Previously inspected:

* Repository: CrossDogBlitz2026/Blitz-board-
* Branch: codex/practice-period-packs
* Commit: 20b149c6b04e50e7a3d39eb5efb87e5d1d11b17c
* App version: 0.27.0
* Coverage version: 16
* Run-fit version: 11
* Blocking version: 8
* Play version: 6
* Reported automated tests: 459
* Reported formation matchups: 9,672

Verify current HEAD before implementing. Preserve subsequent development.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md and docs/ARCHITECTURE.md.

3. Existing source findings

Inspect dist/simulation.js.

The makeSampler function uses piecewise linear waypoints and an exponential acceleration curve with a 0.09-second time constant.

Potential limitations include:

* Abrupt directional changes at waypoints.
* Insufficient braking before route breaks.
* Abrupt stopping at route endpoints.
* Inconsistent velocity tracking.
* Different movement behavior across simulation subsystems.

Most defenders use travel() to advance toward a selected destination. This limits distance per tick but does not generally limit changes in velocity.

Inspect dist/run-fits.js.

The existing advanceRunPursuit function is a useful foundation. It uses current velocity and bounded acceleration, with a modeled 0.20-second pursuit ramp.

Selected run pursuit, force recovery and perimeter replacement already use this mechanism.

The canReachForcePoint function uses a projected acceleration-based reach estimate. Investigate whether that estimate agrees with actual movement when a defender is traveling in an unfavorable direction.

Inspect dist/defense-personnel.js.

Existing archetypes include NT speed of 5.8 yards per second and CB speed of 8.45 yards per second.

These are existing model assumptions, not independently calibrated high-school athlete measurements.

Preserve them unless a specific experiment explicitly changes them.

4. Permanent football intelligence rules

BB-MOV-001 — Movement continuity

Maintain consistent position and velocity.

Players must not teleport, instantly achieve maximum speed or reverse at full speed without finite physical redirection.

Changing an assignment or movement target must not reset velocity.

Distinguish ordinary locomotion from contact displacement, ball placement and other explicit world corrections.

BB-MOV-002 — Acceleration and braking

Acceleration and deceleration must be independently configurable.

Direction changes must depend on current speed, current velocity and physical ability.

Use a bounded combined acceleration budget.

Do not apply maximum acceleration independently on both coordinate axes.

Sharper cuts at higher speeds require greater braking or redirection.

Do not require every directional change to involve a complete stop.

BB-MOV-003 — Movement techniques

Design the architecture to eventually distinguish:

* Forward sprint.
* Controlled approach.
* Shuffle.
* Backpedal.
* Crossover.
* Turn and run.
* Pass-protection footwork.
* Pulling and lead-blocking footwork.
* Contact movement.
* Settling into a stationary position.

Coaching rules determine the selected technique. Athlete attributes determine execution quality.

Body orientation and travel direction must be separate concepts.

Do not implement all these techniques during the initial pilot.

BB-MOV-004 — Route execution

Authored route waypoints represent intended landmarks.

Players must not automatically reach physically impossible landmarks at predetermined times.

A receiver may anticipate his own called route break and prepare his footwork.

A defender must not access an opponent’s future route trajectory.

Preserve coach-drawn routes and their intended geometry.

Do not globally smooth every route or replace hard planted cuts with curved paths.

Receiver movement migration is outside the initial implementation scope because QB readiness and throwing-window calculations depend on route timing.

BB-MOV-005 — Pursuit intelligence

Pursuit must account for:

* Current defender velocity.
* Observed runner position.
* Observed runner velocity.
* Remaining distance.
* Acceleration and braking.
* Available interception angles.
* Assigned leverage.
* Force and cutback responsibilities.
* Relevant blockers.

Use physically feasible interception estimates.

Do not grant defenders knowledge of the runner’s future authored path.

An unreachable interception point must not cause artificial acceleration or teleportation.

Preserve gap discipline.

A force defender must protect outside leverage until his coaching rules permit pursuit.

A cutback defender must not abandon his responsibility merely because the ball moves toward the opposite side.

A replacement force defender must physically reach an appropriate position before being credited with controlling the edge.

BB-MOV-006 — Contact and recovery

Preserve existing blocking and contact mechanics.

The contact system remains responsible for engagement, displacement, holds and release.

Do not apply contact displacement twice.

A defender shedding a block must resume movement from his actual physical state.

Do not automatically restore maximum speed after contact.

Full collision physics, tackling biomechanics and player traffic modeling are separate future chapters.

BB-MOV-007 — Pre-snap motion

A stationary player should begin with zero movement velocity.

A player genuinely moving at the snap should eventually retain his legitimate existing velocity.

Do not fabricate motion velocity if only an endpoint is available.

Preserve existing legal-motion handling and formation adjustments.

Full motion integration is outside the initial pilot.

BB-MOV-008 — Athlete customization

Keep these attributes logically separate:

* Maximum speed.
* Acceleration.
* Braking.
* Directional-change ability.
* Movement technique.
* Contact recovery.
* Recognition.
* Reaction delay.
* Assignment discipline.

A player’s mental ability must not directly increase his physical speed.

Do not invent scientifically validated athlete ratings.

Document all new numerical parameters as simulation assumptions until calibrated using appropriate football data.

5. Initial implementation scope

Do not migrate the entire simulation engine.

Start with a targeted audit and controlled pilot involving existing unblocked run-defense pursuit and force recovery.

1. Characterize the existing movement behavior.
2. Establish whether current movement violates the required physical invariants.
3. If a reproducible inconsistency exists, extend the existing pursuit helper or create a small reusable DOM-free locomotion helper.
4. Align reachability estimates with actual movement constraints.
5. Migrate only the selected pursuit or force-recovery behavior.
6. Protect existing behavior with appropriate replay versioning.
7. Keep new behavior experimental until adequately validated.

If existing movement already satisfies the required invariants, document that finding and add regression tests rather than unnecessarily rewriting it.

6. Movement interface

Required inputs:

* Current position.
* Current velocity.
* Desired movement destination.
* Desired movement technique where applicable.
* Effective athlete speed.
* Acceleration limit.
* Deceleration limit.
* Directional-change constraints.
* Simulation time step.
* Contact status.
* Relevant field boundaries.
* Permitted observations.

Required outputs:

* Updated position.
* Updated velocity.
* Actual movement speed.
* Desired movement direction.
* Actual movement direction.
* Applied physical limitation.
* Arrival or non-arrival status.
* Diagnostic explanation where appropriate.

Maintain existing units:

* Position: yards.
* Velocity: yards per second.
* Acceleration: yards per second squared.
* Engine step: 1/60 second.

Handle zero velocity, repeated destinations, invalid inputs and unreachable movement targets safely.

The drawing viewport must not determine physical field boundaries.

7. Automated acceptance tests

Use explicit fixtures, stable seeds, initial positions, velocities, movement parameters, expected behavior and prohibited behavior.

Implement applicable tests for the pilot and document all deferred scenarios.

1. Stationary athlete accelerates without instantly achieving top speed.
2. Athlete never exceeds the applicable speed cap through ordinary acceleration.
3. Athlete accelerates toward the correct destination.
4. Higher acceleration produces faster short-distance movement.
5. Constant-braking fixture verifies stopping time.
6. Constant-braking fixture verifies stopping distance.
7. Higher approach speed requires greater braking distance under identical braking conditions.
8. Lower braking ability produces longer stopping distance.
9. Athlete cannot reverse 180 degrees instantly at maximum speed.
10. Athlete performs a physically constrained 90-degree direction change.
11. Athlete performs a physically constrained 45-degree direction change.
12. Diagonal movement respects the combined acceleration budget.
13. Changing the movement target does not reset velocity.
14. Repeated identical destinations do not create oscillation.
15. Zero velocity does not create invalid orientation calculations.
16. An athlete approaching a stationary destination can stop without teleporting.
17. Maximum-speed reductions cause controlled braking rather than instantaneous velocity changes.
18. Invalid movement parameters do not produce NaN or infinite coordinates.
19. Mirrored movement scenarios produce equivalent mirrored results.
20. Contact displacement is not applied twice.
21. Block shedding does not instantly restore full speed.
22. Receiver route landmarks remain intact.
23. Coach-drawn assignments retain their intended behavior.
24. A safety moving toward the sideline cannot instantly reverse toward a cutback runner.
25. A defender already moving toward an interception point has a legitimate reachability advantage.
26. A defender moving away from an interception point must account for redirection.
27. Reachable force-recovery opportunity succeeds when physically possible.
28. Unreachable force-recovery opportunity does not create artificial speed.
29. Replacement force receives credit only after physically arriving.
30. Backside cutback responsibilities remain protected.
31. Spill and force responsibilities remain distinct.
32. Scrape-exchange behavior remains intact.
33. Counter puller timing remains intact.
34. RPO decisions remain intact outside the migrated scope.
35. Long running plays can continue beyond the initial drawing viewport.
36. Archived replays retain original behavior.
37. Identical seeds and parameters produce deterministic results.
38. Diagnostic mode does not alter gameplay.
39. Full-film and batch simulations agree.
40. Representative simulations remain performant without excessive memory use.

For each scenario, report actual pass, fail or deferred status.

Do not claim all 40 tests were executed unless they were.

8. Regression requirements

Preserve:

* Pattern-match coverage.
* Run fits.
* Force, spill, alley and cutback.
* Offensive line blocking and protection.
* QB decisions.
* RPO decisions.
* Coach overrides.
* Stable player and play IDs.
* Practice scripts.
* Saved plays.
* Archived film.
* Staff exports.
* Backups.
* Offline operation.
* Existing seeded behavior.

Run targeted tests, npm run verify and npm run bench where applicable.

Compare performance against the current baseline under comparable conditions.

Investigate a median performance regression exceeding 10 percent as a proposed engineering threshold, not a validated iPad release standard.

9. Scientific research

Research supports separating acceleration, braking, directional change and positional movement demands.

References:

High-school football combine research:
https://pubmed.ncbi.nlm.nih.gov/30418328/

High-school combine normative research:
https://pubmed.ncbi.nlm.nih.gov/29489728/

High-school football scrimmage movement research:
https://pubmed.ncbi.nlm.nih.gov/28731979/

Dos’Santos et al., angle and velocity in change-of-direction biomechanics:
https://pubmed.ncbi.nlm.nih.gov/30094799/

Deceleration biomechanics review:
https://pubmed.ncbi.nlm.nih.gov/35643876/

Collegiate defensive back crossover and backpedal research:
https://pubmed.ncbi.nlm.nih.gov/29847531/

NFL positional movement demands:
https://www.mdpi.com/2076-3417/13/16/9278

These studies support the physical principles. They do not establish universal numerical parameters for high-school football players.

Do not substitute NFL athleticism for high-school athleticism.

10. Owner visual verification

Provide a simple practice script allowing me to compare:

* Existing movement versus experimental movement.
* A defender already moving toward the sideline when the runner cuts back.
* A physically reachable force-recovery opportunity.
* A physically unreachable force-recovery opportunity.
* Identical situations with different acceleration and braking abilities.

Use existing Film and Run review tools where possible.

Show the intended destination, actual movement, relevant velocity and reason for any unsuccessful recovery.

Do not require a particular offensive gain merely to demonstrate success.

11. Completion report

Save this specification under docs/football-intelligence/handoffs/BB-FI-02A-CODEX.md.

Update relevant engineering documentation and the football intelligence progress record.

Report:

1. Existing movement behavior.
2. Confirmed limitations.
3. Changes implemented.
4. Working mechanics preserved.
5. Tests executed and results.
6. Deferred tests.
7. Replay compatibility.
8. Performance measurements.
9. Visual verification instructions.
10. Remaining limitations.
11. Current commit.
12. Recommended next engineering task.

Do not claim independent football validation unless it occurred.

Do not merge, deploy or start another intelligence chapter without my authorization.

Complete this as a bounded, carefully tested improvement to Blitz Board.
