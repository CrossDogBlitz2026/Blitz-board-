# BLITZ BOARD FOOTBALL INTELLIGENCE
## BB-FI-07A v1.0.0 — Offensive Formations, Spacing and Structural Intelligence

This specification was developed by my separate football intelligence research department.

Your responsibility is engineering, implementation, testing and documentation.

Preserve all existing working functionality. Do not rebuild Blitz Board or unnecessarily repeat completed football research.

## 1. Engineering baseline

Repository: CrossDogBlitz2026/Blitz-board-

Development branch: codex/practice-period-packs

Latest inspected repository progress:

- Application version: 0.27.0
- Default coverage version: 18
- Experimental athlete-profile coverage version: 19
- Default run-fit version: 11
- Experimental pursuit version: 12
- Blocking version: 8
- Default play version: 6
- Experimental strict QB play version: 7
- Repository-reported passing automated tests: 526
- Static asset checks: 71
- Standard formation matchups: 9,672

Codex additionally reported 496 neutral athlete-profile comparisons covering 78,924 simulation ticks.

Confirmed repository documentation:

- BB-FI-03A ordinary man-coverage perception.
- BB-FI-02A experimental pursuit and force recovery.
- BB-FI-04A experimental strict QB progression.
- BB-FI-06A Rip/Liz hook exchanges.
- BB-FI-05A experimental athlete profiles.

Implementation of BB-FI-01A, BB-FI-01B and BB-FI-26A remains unconfirmed by the research department.

Verify actual HEAD before proceeding. Preserve subsequent development.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant football intelligence specifications.

## 2. Objective

Develop a foundation for understanding offensive formations based on actual player alignment, personnel distribution and football structure rather than formation names alone.

Blitz Board must eventually recognize:

- Personnel grouping.
- Offensive formation.
- Passing strength.
- Run strength.
- Field and boundary.
- Receiver distribution.
- Receiver numbering.
- Attached and detached tight ends.
- Offensive blocking surfaces.
- Offensive line gaps.
- Backfield structure.
- Receiver splits.
- Compressed formations.
- Stack formations.
- Bunch formations.
- Empty formations.
- Unbalanced formations.
- Motion-induced structural changes.
- Potential structural advantages and vulnerabilities.

The initial implementation must be a bounded, read-only formation inspection and explanation pilot.

Do not replace working coverage, protection or run-fit mechanics.

## 3. Permanent football intelligence requirements

### BB-STR-001 — Personnel versus formation

Personnel describes the types of players on the field.

Formation describes where those players align.

Assignment describes what those players are instructed to do.

Preserve these distinctions.

Traditional personnel groupings include:

- 10: One running back, zero tight ends, four wide receivers.
- 11: One running back, one tight end, three wide receivers.
- 12: One running back, two tight ends, two wide receivers.
- 13: One running back, three tight ends, one wide receiver.
- 20: Two running backs, zero tight ends, three wide receivers.
- 21: Two running backs, one tight end, two wide receivers.
- 22: Two running backs, two tight ends, one wide receiver.
- 00: Zero running backs, zero tight ends, five wide receivers.

These conventional groupings assume one quarterback and five offensive linemen.

The existing engine supports 10, 11, 12, 21 and 00.

Do not implement additional personnel packages during this pilot.

An offense can move its running back out of the backfield and create Empty while remaining in 11 personnel.

Do not automatically change personnel because the formation changes.

The existing RB tactical slot can represent a fifth wide receiver.

Do not infer actual physical athlete identity from a tactical slot ID.

Preserve BB-FI-05A athlete identity and profile behavior.

### BB-STR-002 — Distinct formation strengths

Keep the following concepts independent:

1. Passing strength.
2. Blocking surface or run strength.
3. Field strength.
4. Backfield alignment.
5. Protection direction.
6. Coach-declared strength.

Passing strength generally concerns the distribution of receiving threats under the installed coverage convention.

Run strength generally concerns the offensive blocking surface under the installed defensive-front convention.

Field strength concerns actual available space between the football and the sidelines.

Protection direction depends on the selected protection, defensive presentation and declared protection point.

Different coaching systems may resolve strength differently.

A formation may have passing strength to the boundary and a stronger blocking surface toward the field.

Do not force all subsystems to select the same strong side.

For nominal high-school field geometry:

- Field width: 53⅓ yards.
- Left hash to left sideline: approximately 17.78 yards.
- Left hash to right sideline: approximately 35.56 yards.
- Reverse these values on the right hash.
- Middle placement provides equal nominal space.

Distinguish nominal official geometry from the existing engine's approximated coordinates.

Preserve BB-FI-01A geometry requirements and historical behavior.

If the offensive center's position differs from the declared ball location, report the discrepancy rather than silently correcting it.

### BB-STR-003 — Receiver distribution and numbering

Recognize receiving structures including:

- 2×2.
- 3×1.
- 3×2.
- 4×1.
- Other or unsupported distribution.

Number receivers outside-in on each side when that convention applies.

No. 1 is the outside receiver.

No. 2 is the next receiver inside.

No. 3 is the next receiver inside that.

These are alignment-based coverage keys, not permanent physical player identities.

Receiver numbering must not depend on:

- Display names.
- Hidden future routes.
- Hidden blocking assignments.
- The opponent's play-call name.

Distinguish perimeter distribution from legal pass eligibility.

Do not automatically classify all five skill-position players as legally eligible.

Preserve BB-FI-01B eligibility and formation-legality requirements.

For stack formations where receivers have identical lateral coordinates, preserve the existing effective ordering and identify any ambiguity.

Do not automatically change existing man assignments because receiver numbering changes.

### BB-STR-004 — Attached players and blocking surfaces

Distinguish:

- Attached tight end.
- Detached tight end.
- Wing.
- H-back.
- Slot receiver.
- Wide receiver.
- Conventional offensive line member.

A player's position label alone does not establish his blocking surface.

An attached tight end can extend the offensive surface.

A detached tight end generally does not create the same adjacent line surface.

A nearby wing can provide blocking support without necessarily being an on-line extension.

Recognize the conventional gap structure:

- A gap: Between center and guard.
- B gap: Between guard and tackle.
- C gap: Outside tackle or between tackle and attached tight end.
- D gap: Outside attached tight end in a conventional extended surface.

Preserve the existing engine's effective gap landmarks.

Do not silently change gap geometry.

Distinguish actual geometric relationships from existing planner heuristics.

A covered tight end may remain part of the physical blocking surface even if he is ineligible under the applicable rules.

Do not infer legal eligibility solely from a TE label, route or blocking assignment.

Multiple attached players, tackle-over formations and unbalanced offensive lines require additional support.

Identify unsupported structures rather than fabricating assignments.

### BB-STR-005 — Receiver spacing

Measure where appropriate:

- Lateral distance from the center.
- Distance to the nearest adjacent receiver.
- Distance to the sideline.
- Depth relative to the line of scrimmage.
- Receiver depth stagger.
- Total width of a receiving group.
- Distance between the quarterback and running back.
- Attached-player distance from the nearest tackle.

Distinguish:

- Wide splits.
- Reduced or compressed splits.
- Nasty splits.
- Stack alignments.
- Bunch alignments.

These terms do not have universally agreed numerical boundaries.

Do not invent universal distances.

Preserve existing model-specific formation thresholds.

A tightly aligned receiving group may create:

- Release traffic.
- Difficult man-coverage angles.
- Communication problems.
- Different blocking angles.
- Inside and outside leverage opportunities.

These are potential advantages, not guaranteed outcomes.

Do not classify all crossing traffic as illegal contact or automatically successful offensive rubs.

### BB-STR-006 — Backfield structure

Recognize existing supported backfield structures independently from receiver distribution.

Examples:

- Shotgun.
- Pistol.
- Under center.
- Offset running back.
- Singleback.
- I Formation.
- Two-back structure.
- Empty.

Empty describes the absence of a conventional running back remaining in the backfield under the selected formation convention.

It does not automatically establish:

- 00 personnel.
- Five legally eligible receivers.
- Five-man protection.
- A passing play.

The quarterback may still run the football.

Receivers or tight ends may remain in protection.

Do not infer hidden play intent from formation alone.

### BB-STR-007 — Formation changes and motion

Distinguish:

1. Authored formation.
2. Initial observed alignment.
3. Planned motion.
4. Observed motion.
5. Final set alignment where available.
6. Actual snap alignment.
7. Effective defensive adjustment.

A coach diagnostic tool may inspect the authored motion destination.

Individual defenders must not automatically know that destination before observing relevant movement.

Preserve BB-FI-03A causal perception.

Preserve existing motion response choices:

- Hold.
- Travel.
- Bump.
- Reset.
- Scheme-specific adjustments.

Do not teleport defenders into new positions.

Do not erase explicit fixed alignments or drawn assignments.

Do not fabricate a final snap alignment if the existing pipeline does not expose it.

Identify unavailable stages clearly.

### BB-STR-008 — Structural advantages and vulnerability analysis

Eventually identify potential advantages involving:

- Extra blocking surfaces.
- Isolated receivers.
- Horizontal defensive stress.
- Receiver release traffic.
- Defensive leverage.
- Distance to available help.
- Coverage distribution.
- Protection overloads.
- Potential run-fit conflicts.

Distinguish:

- Structural vulnerability.
- Actual assignment violation.
- Physical execution failure.
- Intentional coaching trade-off.
- Unknown information.

An offense with five conventional protectors may face six potential rushers, but that does not establish that six defenders will actually rush.

A defender inside the box is not necessarily a committed run defender.

A structural count must identify:

- Included players.
- Relevant region.
- Measurement stage.
- Applicable counting convention.

Do not automatically predict a successful play or prescribe a winning scheme based on formation counts alone.

## 4. Existing source findings

Inspect dist/simulation.js.

Existing structures include:

- PERSONNEL.
- FORMATIONS.
- makeOffense.
- Formation-specific installation spots.
- Player role and position mapping.

Existing supported formations include:

- Gun Doubles.
- Gun Trips.
- Gun Bunch.
- Tight Doubles.
- Wing formations.
- Pistol.
- Pistol Trips.
- Pistol I.
- Singleback Ace.
- I Formation.
- Empty.
- Empty Bunch.

Preserve all existing formation installations and offensive route behavior.

Inspect dist/formation-offense.js for existing formation-specific concept variations.

Do not recreate those concepts in a separate formation engine.

### Receiver distribution

Inspect dist/motion.js:

- receiverDistribution.
- matchReceiver.
- motionPlayers.

The inspected receiverDistribution implementation includes receiver and back roles at least two yards laterally from the center.

For a player with the back role, inclusion additionally depends on depth greater than -3.1 yards or lateral offset of at least six yards.

These are existing model heuristics.

They are not official football eligibility rules.

The existing matchReceiver strong-side helper resolves equal receiver counts to the right.

Characterize this behavior without changing it.

Do not use motionPlayers as a complete NFHS legality evaluator.

### Coverage strength

Inspect dist/coverage.js:

- formationRead.
- coveragePlan.
- bookJob.
- alignCoverage.
- checkMotionCoverage.

The inspected formationRead implementation:

- Selects the side with more receiving threats.
- Resolves equal counts toward the left on the right hash.
- Otherwise resolves equal counts toward the right.

Existing Trips recognition requires three receivers on the strong side and no more than one on the opposite side.

Existing Bunch recognition requires three receivers within a lateral span of 7.25 yards or less.

Consequently:

- Empty 3×2 may not activate existing strict 3×1 Poach or Special checks.
- Empty Bunch may activate the existing Box check.

Do not automatically classify these distinctions as defects.

They may reflect legitimate installed scheme behavior.

The 7.25-yard threshold is an existing simulation assumption, not a universal football rule.

Investigate the differing strength tie-break conventions between formationRead and matchReceiver.

Document whether the difference affects active current assignments.

Do not unify the conventions during this pilot.

### Run strength and surfaces

Inspect dist/run-fits.js:

- lineGeometry.
- alignRunFront.
- runFitSettings.
- runFitPlan.
- checkMotionFront.

The inspected lineGeometry function:

- Uses fixed C, LG, RG, LT and RT tactical landmarks.
- Recognizes selected tight-end surface extensions.
- Includes a TE within approximately 2.9 yards outside the tackle when its depth is greater than -2.8 yards.
- Compares surface extension using an approximately 0.15-yard tolerance.
- Falls back to receiver-role distribution when surfaces do not establish a preferred side.

These are existing model-specific geometric approximations.

Preserve them.

Expose the difference between:

- Actual player geometry.
- Approximate blocking surface.
- Effective planner-selected run strength.
- Explicit coach override.

Do not classify the existing surface heuristic as a complete legal-line or unbalanced-formation evaluator.

### Protection direction

Inspect dist/protection.js:

- protectionFront.
- passSet.
- Selected protection point.
- Visible defensive load.

The inspected protectionFront uses a defensive-position region of approximately y <= 7.5 yards and lateral distance <= 14.5 yards from the center.

It considers weighted defensive load, selected protection and declared protection point.

This is a protection-specific heuristic.

Do not treat it as a universal defensive box count.

Preserve manually selected protection direction and point.

### Hash remapping

Inspect dist/situation.js:

- putPlayerOnHash.
- applyHash.
- fixedSplit.
- remapPlayer.

The existing high-school hash remapping uses elastic spacing and selected fixed split bands for Bunch and Empty players.

Do not apply another spacing transform during formation inspection.

Inspect the actual resolved positions.

Preserve historical route geometry, saved plays and existing hash behavior.

## 5. Initial implementation scope

Implement one bounded, read-only formation inspection pilot.

Prefer:

- Existing formation inspector.
- Existing assignment inspector.
- Coverage review.
- Run review.
- Practice review.

Start with:

1. Gun Doubles.
2. Gun Trips.
3. Empty 3×2.
4. Empty Bunch.
5. Attached versus detached tight end.

The inspector should explain what the current engine sees and how its existing planners interpret the formation.

Do not create a second simulation engine.

Do not alter:

- Current coverage assignments.
- Existing run-fit decisions.
- Existing blocking.
- Current formation thresholds.
- Existing motion behavior.
- Existing route geometry.
- Historical replay behavior.

Do not implement:

- New personnel groupings.
- Tackle-over mechanics.
- Complete unbalanced-line support.
- New defensive checks.
- Full legal formation adjudication.
- Automated play recommendations.
- New formation-specific success probabilities.

If equivalent functionality already exists, characterize and improve it rather than duplicating it.

If a reproducible football intelligence problem is discovered, document it with controlled fixtures and propose a separately authorized versioned correction.

Do not silently correct gameplay during this diagnostic pilot.

If safe UI integration is too broad, deliver the pure inspector, pinned fixtures, tests and a migration proposal.

## 6. Inspection inputs

Use existing architecture and naming conventions.

Suggested inputs:

- Read-only setup or actual alignment snapshot.
- Selected inspection stage.
- Stable offensive and defensive player IDs.
- Personnel grouping.
- Authored formation ID.
- Player roles and positions.
- Actual player coordinates.
- Ball location.
- Hash profile.
- Effective mechanic versions.
- Existing coach overrides.
- Existing observed motion state where available.
- Existing line/back and eligibility evidence where available.
- Existing planner outputs from the same inspection stage.

Validate:

- Unique player IDs.
- Presence of the center reference.
- Finite coordinates.
- Valid snapshot structure.
- Supported inspection stage.

Do not mutate the actual play.

If necessary information is missing, return a clear unavailable or unknown result.

Do not produce NaN or infinite coordinates.

## 7. Required inspection outputs

Where supported, report:

- Authored formation name.
- Personnel grouping.
- Observed formation structure.
- Left and right receiver counts.
- Receiver IDs and numbering.
- Central or deep backfield players.
- Player lateral splits.
- Receiver group width.
- Receiver depth stagger.
- Available sideline space.
- Nominal and actual field geometry.
- Passing strength.
- Blocking surface strength.
- Protection direction and point.
- Actual current coverage check.
- Actual run-fit surface and gaps.
- Preserved individual assignments.
- Relevant formation and motion adjustments.
- Unsupported configurations.
- Missing evidence.
- Applied model thresholds and rule versions.

Distinguish raw geometric measurements from planner-resolved decisions.

Do not duplicate existing planner logic in a way that creates conflicting explanations.

Reuse actual planner calculations where possible.

If a particular planner output is unavailable, identify it as not evaluated.

The inspector must remain a coach diagnostic tool.

Do not expose unrestricted coach-level world information to individual player decision functions.

## 8. Proposed automated acceptance tests

The following 36 scenarios constitute the proposed acceptance and characterization matrix.

Use controlled snapshots, explicit initial conditions, stable player IDs, assignments and appropriate mechanic versions.

Use both high-school hashes where appropriate.

For gameplay regressions, compare identical seeds, including seed zero and at least one nonzero seed.

1. Stock 11 Doubles: recognize two receiving threats on each side and separate deep backfield.
2. Same players shifted into Trips: recognize 3×1 without changing personnel.
3. Running back moves outside to create Empty: recognize new structure while preserving 11 personnel.
4. Stock 00 Empty: RB tactical slot represents a wide receiver, not automatically a running back.
5. Empty 3×2 versus Poach: report the actual existing strict Trips check decision without changing it.
6. Empty Bunch 3×2 within existing threshold: report actual Box check.
7. Wide 3×1 outside Bunch threshold: preserve actual fallback behavior.
8. Bunch span of 7.24, 7.25 and 7.26 yards: characterize existing inclusive boundary.
9. Same lateral Bunch span with different depth stagger: distinguish depth without inventing a new coverage check.
10. Stack receivers with identical lateral coordinates: preserve identities and identify ordering ambiguity.
11. Centered and offset deep backs: characterize existing distribution inclusion and exclusion.
12. Receiver lateral offsets of 1.99, 2.00 and 2.01 yards: characterize existing receiver-distribution boundary. Also test back depth immediately around -3.1 yards.
13. Mirrored left and right HS hashes: correctly report nominal short and wide sides separately from actual engine coordinates.
14. Middle hash: report balanced field space while preserving existing planner tie-break.
15. Center manually displaced from nominal ball location: identify discrepancy without mutation.
16. Trips toward boundary with TE surface toward field: distinguish passing, run and field strength.
17. Balanced 2×2 on right hash: characterize different existing strength tie-break conventions.
18. Attached TE outside tackle: report existing surface extension and C/D gap landmarks.
19. Same TE detached beyond existing attachment threshold: report actual planner interpretation.
20. TE positions around the existing 2.9-yard lateral and -2.8-yard depth boundaries: preserve exact threshold behavior.
21. Nearby off-line wing: distinguish geometric blocking support from legal on-line extension.
22. Ace with two attached tight ends: report both surfaces and existing gap geometry.
23. Covered versus uncovered attached TE with appropriate external eligibility evidence: preserve identical physical surface while distinguishing eligibility or unknown status.
24. Unsupported tackle-over alignment: preserve IDs, identify existing planner limitation and prohibit invented gap assignments.
25. Pistol, I, under-center and offset Gun: distinguish backfield geometry.
26. Identical alignment with different hidden routes, block flags or play types: raw geometry must remain identical.
27. Automatic versus manual protection point: distinguish protection direction from formation strength.
28. Set shift from Doubles to Trips: inspect correct available stage and preserve personnel.
29. Late jet motion with hold, bump or travel: preserve actual defensive response and fixed alignment.
30. Stock Bunch and Empty hash remapping: inspector performs no additional coordinate transformation.
31. Rename formation or staff profile without changing geometry: preserve all underlying football behavior.
32. Missing center, duplicate IDs or invalid coordinates: safe unavailable result without mutation.
33. Explicit match, run-gap or drawn movement override: preserve and identify override.
34. Historical coverage v16, v17 and v18, experimental coverage v19, run-fit v12 and strict play v7: preserve historical and opt-in behavior.
35. Inspector enabled versus disabled across full-film, headless, worker, practice and saved-play paths: identical gameplay.
36. Positive control: move one receiver across the formation and attach or detach a TE. The appropriate structural outputs must change. Also verify bounded memory and processing overhead.

For each implemented test, record:

- Initial setup.
- Inspection stage.
- Relevant coordinates.
- Personnel.
- Actual planner and mechanic versions.
- Expected structure.
- Expected planner interpretation.
- Prohibited behavior.
- Actual result.
- Pass or fail.

Explicitly identify deferred tests.

Do not claim all 36 tests passed unless they were actually executed.

Do not migrate unsupported future mechanics merely to satisfy the proposed test matrix.

## 9. Regression and compatibility

Preserve:

- Existing offensive formation presets.
- Existing player and call IDs.
- Existing personnel mapping.
- Existing route geometry.
- Existing coach overrides.
- Existing pattern-match coverage.
- Coverage v17 and v18.
- Experimental athlete-profile coverage v19.
- Existing offensive line protection.
- Existing run blocking.
- Existing run fits.
- Default run-fit v11.
- Experimental pursuit v12.
- Default hybrid QB v6.
- Experimental strict QB v7.
- Existing RPO mechanics.
- Historical replays.
- Practice scripts.
- Saved plays.
- Staff exports.
- Workspace backups.
- Offline operation.
- Worker simulations.
- Seeded reproducibility.

Pure diagnostic inspection should not require a new gameplay mechanic version.

If identical resolved inputs produce different gameplay because inspection was enabled, treat that as a regression.

Do not hide unintended changes behind a version bump.

Historical film must not be relabeled using newer football semantics unless clearly identified as a current inspection of the historical setup.

Run applicable focused tests, npm run verify and npm run bench.

Compare performance under comparable conditions.

Investigate a median processing-time regression exceeding 10% as a proposed engineering threshold, not a validated physical iPad limit.

Avoid adding per-tick formation inspection work to every simulation.

Preserve current physical iPad, offline Files and actual-size printing release gates.

## 10. Owner visual verification

Provide approximately six to eight pinned review examples:

A. Gun Doubles with balanced receiver distribution.

B. Trips toward the high-school field side.

C. Trips toward the high-school boundary.

D. Empty 3×2.

E. Empty Bunch.

F. Attached tight end.

G. Detached tight end.

H. Optional set-shift or motion example.

Use comparable situations and stable seeds.

Show:

1. Personnel.
2. Actual offensive structure.
3. Numbered receivers.
4. Passing strength.
5. Blocking surface strength.
6. Field and boundary.
7. Protection direction where available.
8. Existing defensive checks.
9. Relevant explicit overrides.
10. Any disagreement between the different strength conventions.

Explain how I can inspect these examples using existing Practice, Film, Coverage or Run review tools.

Do not use final yardage or completion percentage alone to establish correct formation intelligence.

## 11. Research references

USA Football — Vince DiGaetano, communicating perimeter support and formation strengths:

https://blogs.usafootball.com/blog/2778/communicating-perimeter-support-with-three-and-four-down-linemen

Kyle Langhoff — Fixed-front field and boundary defense:

https://americanfootballquarterly.com/article/6282-fixed-front-defending-trips-to-the-field-and-in-t/

Compressed formation coaching:

https://americanfootballquarterly.com/article/5647-expand-the-field-with-compressed-formations/

Empty formation spacing and conversion routes:

https://americanfootballquarterly.com/article/5418-conversion-routes-in-the-empty-offense-the-pivot/

Bob Davie — Unbalanced offensive formations:

https://assets.espn.go.com/ncf/columns/davie/1463998.html

USA Football — Using field space to stress the defense:

https://blogs.usafootball.com/blog/1299/using-field-space-to-stress-the-defense

USA Football — Rich Alercio, Pin and Pull:

https://blogs.usafootball.com/blog/2887/the-pin-and-pull-scheme-and-why-it-s-difficult-to-defend

AFCA — Conner McQueen, packaging motions into base offensive schemes:

https://www.afca.com/packaging-motions-into-base-offensive-schemes/

AFCA — Multiplicity in fire-zone coverages:

https://www.afca.com/finding-multiplicity-in-fire-zone-coverages/

USA Football — Scouting opponent Empty formations:

https://blogs.usafootball.com/blog/910/6-questions-to-ask-when-breaking-down-an-opponent-s-empty-set-formations

USA Football — Tight-end eligibility at the snap:

https://blogs.usafootball.com/blog/1557/ask-the-official-a-tight-end-can-be-covered-before-the-snap-and-still-be-an-eligible-receiver

These sources demonstrate established football concepts and different coaching philosophies.

They do not establish universal receiver-split distances, formation-success probabilities or a complete high-school legality determination.

The research department has not completed a full licensed current NFHS or CIF rulebook review.

Do not invent legal determinations, calibrated probabilities or universal coaching thresholds.

## 12. Completion requirements

Save this specification under:

docs/football-intelligence/handoffs/BB-FI-07A-CODEX.md

Save actual implementation findings and verification under:

docs/football-intelligence/BB-FI-07A.md

Update the relevant engineering documentation and intelligence progress records without overwriting newer evidence.

Report to me:

1. Existing offensive formation capabilities.
2. Confirmed limitations.
3. Inspection features implemented.
4. Supported and unsupported formation structures.
5. Passing, run and field strength conventions.
6. Actual existing planner behavior.
7. Confirmed inconsistencies requiring separate future correction.
8. Mechanics preserved.
9. Tests executed, passed, failed and deferred.
10. Historical replay compatibility.
11. Performance measurements.
12. Owner visual verification instructions.
13. Remaining football and engineering limitations.
14. Current branch and commit.
15. Recommended next engineering task.

Distinguish software verification from independent coaching validation.

Do not claim independent validation unless it occurred.

Do not merge, deploy or begin the next intelligence chapter without my authorization.

Complete this as a bounded, carefully tested improvement to Blitz Board.