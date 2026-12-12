# BLITZ BOARD FOOTBALL INTELLIGENCE
## BB-FI-09A v1.0.0 — Wide Receiver Intelligence and Adaptive Route Foundations

This specification was developed by my separate football intelligence research department.

Implement one bounded improvement within the existing Blitz Board application. Preserve all existing functionality. Do not rebuild the passing engine.

## 1. Engineering baseline

Repository: CrossDogBlitz2026/Blitz-board-

Development branch: codex/practice-period-packs

Latest located repository-reported baseline:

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

BB-FI-08A implementation was unconfirmed at the research inspection.

Verify actual HEAD before proceeding. Preserve subsequent work, including any newer QB observation pilot.

Reconcile the complete BB-FI-07A specification against its originally partial implementation if still outstanding.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant intelligence specifications.

## 2. Objective

Develop a foundation for intelligent receiver behavior involving:

- Defensive leverage.
- Cushion.
- Release selection.
- Route stem.
- Route timing.
- Breaking points.
- Separation.
- Spatial awareness.
- Authorized route adjustments.
- QB-receiver coordination.
- Contact disruption.
- Catch execution.

Do not confuse a receiver's assignment with whether he receives the football.

A receiver can correctly execute a clearout or complementary route without being targeted.

## 3. Permanent intelligence rules

### BB-WR-001 — Route responsibilities

Separate:

- Alignment.
- Physical athlete identity.
- Tactical slot.
- Assigned route.
- Release.
- Stem.
- Breakpoint.
- Intended landmark.
- Route tempo.
- Catch responsibility.
- Postcatch responsibility.

Preserve stable player IDs and coach overrides.

Do not infer legal pass eligibility solely from tactical slot, route assignment or position label.

### BB-WR-002 — Release and leverage

Receivers may evaluate observed:

- Defender position.
- Inside or outside leverage.
- Cushion.
- Defensive movement.
- Available sideline space.
- Nearby traffic.
- Relevant help defenders.

Receivers must not automatically know hidden coverage assignments.

Preserve the called route unless an installed rule authorizes an adjustment.

A receiver should eventually be able to threaten leverage, attack cushion, release past a defender and regain the intended route landmark.

Do not introduce a universal release technique or automatically select whichever movement maximizes separation.

### BB-WR-003 — Route movement and timing

Distinguish:

- Route depth relative to the line of scrimmage.
- Total distance traveled.
- Lateral split.
- Elapsed time.
- Actual velocity.
- Intended movement.
- Actual position.

Preserve BB-FI-02A physical continuity.

A route adjustment must not teleport the receiver, rewind his position or instantaneously eliminate momentum.

Preserve actual contact effects.

Do not add duplicate acceleration delays or contact penalties.

Existing route depths and timing parameters are model assumptions, not universal football standards.

### BB-WR-004 — Fixed and adaptive routes

Fixed routes are legitimate coaching assignments.

Conditional route adjustments must be explicitly installed.

Different Mesh systems use different rules.

Some permit settling in zone and continuing against man. Others use fixed crossers, separate sit routes, vertical choices or other assignments.

Do not globally convert all crossing routes into option routes.

Do not infer an adaptive rule from a play name such as Mesh or Stick.

An authorized adjustment must define:

- Available alternatives.
- Relevant observations.
- Decision location.
- Decision timing.
- Commitment.
- Fallback.
- Release or termination conditions.

### BB-WR-005 — Causal receiver decisions

Use time-stamped delivered observations.

Separate:

- Cue occurrence.
- Cue availability.
- Evaluation.
- Decision.
- Commitment.
- Physical execution.

Identical delivered observations, policy, own state and seed must produce identical decisions until relevant evidence diverges.

A trailing defender is evidence of pursuit, not proof of man coverage.

Pattern-match defenders may carry crossing receivers.

Missing observations must remain unknown.

Do not use hidden coverage labels, future defensive movement or private defender decisions.

### BB-WR-006 — QB synchronization

The quarterback and receiver know their installed play and permitted route alternatives.

They must not automatically know each other's private decisions.

A quarterback may anticipate a fixed intended landmark.

He must not query an adaptive receiver's unobserved future branch or use the realized future route sampler as an oracle.

For the initial pilot, treat an adaptive target as unresolved until sufficient branch evidence is delivered to the QB.

Other authorized QB reads and hot answers must remain available.

Preserve existing progression deadlines and actual pressure.

Do not grant artificial protection time while a receiver decides.

Once a pass has been released, preserve its target and outcome rolls.

Do not automatically redirect the football to match a later receiver decision.

### BB-WR-007 — Execution and outcomes

Distinguish:

- Successful release.
- Route timing.
- Separation.
- Throwing-lane obstruction.
- Catch opportunity.
- Actual catch.
- Contested catch.
- Yards after catch.

A good route can produce an incomplete pass.

A poor route can produce a completion.

Preserve existing catch and interception mechanics during this pilot.

Do not claim every crossing-route interaction is a legal rub or successful pick.

Do not invent a universal five-yard contact rule or introduce incomplete penalty adjudication.

### BB-WR-008 — Compatibility

Preserve:

- Existing fixed routes.
- Existing coach overrides.
- Historical replays.
- Existing athlete profiles.
- Existing mechanic versions.
- Stable player and play IDs.
- Seeded outcomes.
- Practice scripts.
- Saved plays.
- Staff exports.
- Backups.
- Offline operation.
- Worker simulation.

Experimental behavior must be explicitly selected and versioned.

Diagnostics must not change gameplay or random-roll consumption.

## 4. Existing source findings

Inspect dist/simulation.js:

- routeTemplate.
- makeSampler.
- Offensive mover update.
- resolvePass.
- advanceCatch.

The existing route sampler uses authored waypoints and an approximate acceleration expression based on elapsed time.

The inspected ordinary mover path directly samples route positions.

A general adaptive receiver decision system and continuous receiver velocity contract were not established in that path.

Do not replace all route movement.

Inspect dist/snap-contact.js:

- startSnapContact.
- displaceRoute.
- stepPress.
- stepChuck.
- finishChip.

The existing displaceRoute logic wraps the current sampler with timing delay and lateral displacement.

It also records routeHeldUntil and wasChucked.

Preserve contact precedence and actual release timing.

A new route adjustment must not erase an active jam or chuck, duplicate contact penalties or return a receiver to his original starting point.

Inspect dist/quarterback.js:

- flightWindow.
- scoutWindows.
- strictPass.
- choosePass.
- releasePass.

The QB currently samples an intended receiving location at estimated ball arrival.

The existing modeled flight speed is approximately 29 yards per second.

This is an engine assumption, not calibrated high-school throwing data.

Fixed own-route anticipation is legitimate.

However, an adaptive receiver's private branch must not become automatically available through the same sampler.

Inspect any newer BB-FI-08A observation adapter before integrating this pilot.

Inspect dist/coverage.js, dist/coverage-reads.js and dist/man-coverage.js.

Preserve existing defender responses to actual observed receiver movements.

Do not teach defenders to anticipate the receiver's hidden adaptive decision.

## 5. Initial implementation scope

Implement one optional experimental Mesh crosser policy:

Settle or continue.

Use one eligible nonblocking receiver, preferably H in the existing conventional stock Mesh concept, after verifying actual route and assignment.

Other receivers retain their existing routes.

The experimental policy must be explicitly installed and pinned.

Do not change stock Mesh behavior.

Initially exclude:

- RPO.
- Designed screens.
- Scrambling.
- Active chip or blocking assignments.
- Active jam or chuck.
- Explicit incompatible drawn route overrides.
- Unsupported formations or QB policies.

Do not implement:

- General option-route engine.
- Complete press-release AI.
- Full receiver biomechanics.
- New catch probability models.
- Universal man/zone classification.
- Full QB rewrite.
- New passing concepts.
- Automatic offensive optimization.

If the existing QB architecture cannot safely handle an unresolved adaptive target, deliver a pure receiver-policy implementation, controlled diagnostic fixtures and a documented migration proposal.

Do not manufacture omniscient QB behavior to demonstrate the feature.

## 6. Experimental decision contract

Use an explicitly authored decision gate after the Mesh crossing landmark.

The receiver must physically reach the appropriate region before becoming eligible to choose.

Define a bounded decision window and deadline.

Suggested synthetic engineering controls:

- Existing 60 Hz simulation.
- Six-tick observation delay.
- Zero-delay comparison.
- Twelve-tick maximum evaluation window after gate crossing.
- One branch commitment per snap.

These are experimental settings, not validated human reaction times.

Use delivered defensive positions and prior measured movement.

Do not inspect:

- Actual defenseCall.
- Hidden man assignments.
- Actual future route paths.
- Private defender intentions.
- Future contact results.

Suggested controlled trailing-defender fixture:

- Defender is behind the receiver along his crossing direction.
- Lateral trailing distance is no greater than three yards.
- Depth difference is no greater than two yards.
- Defender is moving in the crossing direction at approximately two yards per second or faster.

These numerical boundaries are synthetic fixture parameters.

They are not universal football coaching thresholds.

Require actual previous movement samples before inferring pursuit.

For settling:

- Define an authorized stop landmark and bounded corridor.
- Check whether relevant delivered defender positions occupy the corridor or stop area.
- Use a proposed 2.5-yard proximity threshold for controlled fixture comparisons.
- Verify the receiver can physically reach and stop in the permitted area.

Use the following conceptual decision:

1. If unsupported or overridden, preserve existing behavior.
2. If the gate is not reached, continue existing route.
3. If observations are not yet available, remain unresolved until the permitted deadline.
4. If trailing pursuit is observed, continue.
5. If the stop area is occupied, continue.
6. If evidence conflicts, continue.
7. If stopping is physically infeasible, continue.
8. If evidence remains unknown at the deadline, continue.
9. If an authorized stop window is clear and reachable with no conflicting cue, commit to settle.
10. After commitment, prohibit repeated branch switching.

Do not describe a clear window as proof that the defense is playing zone.

The receiver must not search the entire field for an arbitrary open location.

## 7. Physical execution

Preserve the existing route before the decision gate.

For an authorized settle:

- Start from actual position.
- Preserve actual incoming velocity.
- Apply bounded braking.
- Respect the authorized stop region.
- Preserve field constraints.
- Preserve contact precedence.

Reuse suitable versioned movement helpers if safe.

If the receiver cannot stop within the authorized region, continue rather than teleporting.

If later physical disruption prevents correct execution, expose that failure.

Do not allow a branch change after the ball has been released.

Do not change unrelated receivers' assignments.

Do not change existing catch and postcatch mechanics.

## 8. Quarterback integration

The quarterback may know both installed route alternatives.

Before the receiver's selected branch is independently observable, treat that candidate as unresolved.

Do not access a private receiver branch flag to select a throw.

Do not sample an unresolved adaptive receiver's actual future trajectory.

Use delivered evidence of actual movement changes to establish branch recognition.

For example, controlled fixtures may use consecutive samples showing the receiver slowing near the agreed settle landmark.

Document the exact synthetic recognition criteria.

After sufficient evidence is available, the QB may predict the intended landmark using the installed shared rule and available observations.

Preserve:

- Current authorized progression.
- Hot-answer authorization.
- Existing conversion logic.
- Actual sack resolution.
- Existing terminal deadlines.
- Previously released pass targets.

If safe integration requires a major quarterback rewrite, stop at the pure policy and diagnostic proof.

## 9. Diagnostic outputs

Record meaningful events including:

- Receiver ID.
- Active policy and version.
- Authored route.
- Decision gate.
- Observation tick.
- Availability tick.
- Evaluation tick.
- Relevant defender IDs.
- Delivered positions and movement.
- Pursuit cue.
- Occupied-window cue.
- Unknown evidence.
- Intended stop.
- Physical feasibility.
- Selected branch.
- Decision reason.
- Actual movement.
- QB permitted read.
- QB branch-recognition evidence.
- Ball release and target.

Coach diagnostics may display actual receiver state before the QB recognizes it.

Do not feed this coach-level information into player decision logic.

Use bounded, detached diagnostic data.

## 10. Proposed acceptance tests

Use controlled fixtures, stable player IDs, first-and-10 at own 35, both high-school hashes and seeds 0 and 27 where applicable.

The following 40 scenarios are proposed.

1. Stock Mesh without experimental pin: exact historical behavior.
2. Tagged receiver only: no changes to unrelated receivers.
3. Clear reachable stop window: authorized settle after gate.
4. Observed trailing pursuit: continue.
5. Occupied stop area: continue.
6. Conflicting pursuit and clear-window evidence: continue.
7. Gate not reached: no premature branch.
8. Cue occurs at tick 20 with six-tick delay: no response before tick 26.
9. Identical observations with changed hidden coverage assignment: identical decision prefix.
10. Identical observations with changed future defender movement: no early divergence.
11. Missing or stale observations: unknown and explicit fallback.
12. Zero versus six observation ticks: independent timing effect.
13. Trailing-distance, depth and velocity threshold boundaries: exact documented behavior.
14. Stop-area proximity boundary: exact documented behavior.
15. Repeated or oscillating cues: no duplicate branch commitment.
16. Stop region physically unreachable: continue.
17. Reachable stop: continuous movement and bounded braking.
18. Stop location outside authorized field region: reject or explicitly exclude.
19. Active contact or drawn override: preserve existing behavior.
20. Contact after commitment, if supported: no duplicate penalty or position reset.
21. QB evaluates receiver before branch is observable: unresolved candidate.
22. Identical QB observations with different hidden receiver branch: identical QB decision prefix.
23. Sufficient delivered branch evidence: permit appropriate authorized QB evaluation.
24. Pass already released: no route conversion or ball retargeting.
25. Fixed route against press jam versus bail: preserve distinction.
26. Chip or chuck delays: preserve existing timing and QB readiness.
27. Inside versus outside leverage against off coverage: characterize without requiring new release mechanics.
28. Double move with identical early stem: no premature defensive knowledge.
29. Complementary Mesh crossers and clearouts: preserve spacing and unrelated assignments.
30. Stick option, deep choice, RPO, screen and scramble: unchanged outside pilot scope.
31. Clean versus contested catch: preserve existing outcome mechanics.
32. Mirrored high-school hashes: appropriate equivalent behavior.
33. Historical coverage, run-fit and QB versions: preserve exact prior behavior.
34. Practice pins, saved calls, drives, backups and staff export: preserve compatible snapshots.
35. Full-film versus headless and worker simulation: consistent decisions and outcomes.
36. Diagnostics enabled, disabled or mutated by callback: identical gameplay.
37. Same seeds, renamed display labels and reordered unrelated profiles: deterministic output.
38. Invalid gate, thresholds, IDs or version: safe bounded validation.
39. Representative performance and memory testing.
40. Positive control: actual observed stop window clears before the authorized decision. Receiver responds appropriately; QB responds only after separate permitted evidence.

Tests 1–24 address the selected pilot.

Tests 25–31 characterize or preserve broader football mechanics.

Tests 32–40 address compatibility and verification.

For each applicable test, record:

- Initial conditions.
- Called assignments.
- Actual coordinates and movement.
- Relevant observations.
- Availability tick.
- Expected decision.
- Expected movement.
- Prohibited behavior.
- First decision divergence.
- Actual pass, fail or deferred result.

Verify identical available observation prefixes before claiming causal equivalence.

Do not claim all 40 tests passed unless actually executed.

## 11. Regression and performance

Run applicable focused tests, npm run verify and npm run bench.

Preserve all existing football mechanics and previous experimental opt-ins.

Use appropriate replay versioning.

Old film must not resolve against mutable current coaching or athlete profiles.

Compare performance under equivalent conditions.

Report processing time, simulated ticks, per-tick cost and memory.

Investigate median performance regressions exceeding 10% as a proposed engineering threshold, not a validated iPad release requirement.

Keep current physical iPad, offline Files and measured printing release gates open.

## 12. Owner visual verification

Provide approximately four to six pinned examples:

A. Existing fixed Mesh.

B. Experimental receiver settles in an available window.

C. Receiver continues against observed pursuit.

D. Receiver continues because the stop area is occupied.

E. Missing or delayed evidence.

F. Optional pressure before receiver commitment.

Show:

- Installed route.
- Receiver observations.
- Decision timing.
- Actual movement.
- QB observation timing.
- QB progression.
- Actual pass result.

Do not grade the receiver solely by whether the pass was completed.

Use existing Film and Practice controls.

## 13. Research references

USA Football — Press release:
https://blogs.usafootball.com/blog/7121/coaching-the-wide-receiver-the-press-release

USA Football — Beating loose coverage:
https://blogs.usafootball.com/blog/7192/blank

USA Football — Second-level slot releases:
https://blogs.usafootball.com/blog/7237/coaching-the-wide-receiver-2nd-level-slot-releases

USA Football — Separation techniques:
https://blogs.usafootball.com/blog/7334/coaching-the-wide-receiver-separation-techniques

AFCA — Winning vertically:
https://www.afca.com/winning-vertically-at-the-wr-position/

Mike Emendorfer — Mesh pass play:
https://gridironstrategies.com/article/mesh-pass-play

Caleb Corrill — Stick option:
https://www.glazierclinics.com/football-coach-resources/quick-game-cheat-code-stick-concept-option

Jake Brown — Mesh concept:
https://www.glazierclinics.com/football-coach-resources/the-only-mesh-concept-your-offense-needs-full-field-breakdown

USA Football — Catching principles:
https://blogs.usafootball.com/blog/7859/principles-of-catching-the-football

AFCA — Antoine Mason receiver drills:
https://www.afca.com/skills-drills-antoine-mason-saginaw-valley-state-wide-receiver-drills/

These sources support coaching principles and different installed systems.

They do not establish calibrated high-school reaction times, route-conversion thresholds, movement parameters or catch probabilities.

Do not invent those values.

## 14. Completion requirements

Save this specification under:

docs/football-intelligence/handoffs/BB-FI-09A-CODEX.md

Save actual implementation findings under:

docs/football-intelligence/BB-FI-09A.md

Update relevant engineering documentation.

Report:

1. Current branch and commit.
2. Existing receiver capabilities.
3. Chapter 07A and 08A status.
4. Implemented changes.
5. Active and unsupported policies.
6. Exact experimental parameters.
7. Receiver and QB observation boundaries.
8. Tests executed, passed, failed and deferred.
9. Historical compatibility.
10. Performance.
11. Owner visual verification instructions.
12. Remaining football limitations.
13. Recommended next engineering task.

Distinguish software verification from independent coaching validation.

Do not merge, deploy or begin another chapter without my authorization.

Complete this as one bounded, carefully tested improvement.

END OF BB-FI-09A SPECIFICATION.