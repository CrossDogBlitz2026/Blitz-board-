BLITZ BOARD FOOTBALL INTELLIGENCE

BB-FI-04A v1.0.0 — Decision-making, Reaction, Commitment and Recovery

This specification was developed by my separate football intelligence research department.

Your responsibility is engineering, implementation, testing and documentation. Do not repeat completed football research unnecessarily.

Preserve all existing working functionality. Do not rebuild Blitz Board.

1. Current engineering baseline

Latest inspected development branch:

* Repository: CrossDogBlitz2026/Blitz-board-
* Branch: codex/practice-period-packs
* Application version: 0.27.0
* Coverage version: 17
* Run-fit version: 11
* Blocking version: 8
* Play version: 6
* Repository-reported automated tests passed: 469
* Repository-reported formation matchups: 9,672

The research department confirmed the documented BB-FI-03A ordinary man-coverage perception pilot.

Verify actual current HEAD before proceeding. Preserve subsequent work.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant previous intelligence specifications.

2. Objective

Develop a foundation for realistic player decision-making.

Distinguish:

* Observation.
* Recognition.
* Interpretation.
* Decision selection.
* Commitment.
* Reaction.
* Physical execution.
* Reassessment.
* Recovery.
* Outcome.

These are simulation abstractions, not a claim that human cognition follows a rigid sequence.

A correct decision must not automatically guarantee a successful outcome.

Players must not automatically know hidden opponent assignments, future opponent movements or decisions.

Preserve the separate physical movement requirements of BB-FI-02A and causal perception requirements of BB-FI-03A.

3. Permanent intelligence rules

BB-DEC-001 — Causal timing

Where applicable, separately track:

* Time an observable event occurs.
* Time information becomes available to the player.
* Time the information is evaluated.
* Time the decision is committed.
* Time movement intent changes.
* Time physical movement responds.

No decision may depend on a cue that has not yet become available.

Pre-called assignments and anticipated own-route actions do not require unnecessary new reaction delays.

Do not charge an existing reaction delay twice.

Prefer integer engine ticks at the existing 60 Hz simulation rate.

BB-DEC-002 — Position-specific decision policies

Every position must eventually have configurable:

* Primary assignment.
* Primary and secondary keys.
* Permitted decisions.
* Decision priorities.
* Commitment conditions.
* Reassessment conditions.
* Emergency exceptions.
* Assignment release conditions.

A global best-action score must not override mandatory football assignments.

Examples:

* Linebackers maintain their assigned run fits and coverage responsibilities.
* Safeties protect uncapped vertical threats until an authorized exchange or other release condition.
* Offensive linemen maintain blocking responsibilities until a legitimate exchange is available.
* Quarterbacks use their selected reading philosophy.
* Called blitzers execute their own assignments rather than waiting for unnecessary run/pass confirmation.

BB-DEC-003 — Decision lifecycle

Support equivalent existing states or a reusable conceptual model involving:

* Prepared.
* Reading.
* Unknown.
* Tentative.
* Committed.
* Executing.
* Reassessing.
* Recovering.
* Terminal.

A player may continue controlled movement while information remains incomplete.

Maintain relevant decision state across ticks.

Do not reset movement velocity when a decision changes.

Separate assignment ownership, decision intent and physical execution.

BB-DEC-004 — Confirmation and commitment

Players must not repeatedly switch assignments because of insignificant changes in available evidence.

Allow policy-specific confirmation and persistence.

Conflicting evidence can cancel a pending decision.

New decisive evidence can trigger reassessment.

Urgent authorized threats can override normal decision timing.

Do not impose a universal minimum commitment period that prevents legitimate emergency responses.

A completed irreversible action, such as a released forward pass, must not be undone by later observations.

BB-DEC-005 — Quarterback decision philosophies

Support a future architecture capable of:

1. Strict progression.
2. Coverage-based reads.
3. Conflict-defender reads.
4. Hybrid progressions with authorized opportunistic overrides.

The existing hybrid behavior must remain the default.

For strict progression:

* Evaluate the currently permitted receiver.
* Select that receiver if the window is viable and the timing is appropriate.
* Reject and advance when required.
* Evaluate the next receiver only when the progression permits it.
* Allow specifically authorized hot answers and alerts.
* Do not select an unrelated receiver merely because an engine-wide evaluation identifies a better window.

The quarterback may anticipate his own called route landmarks.

He must not automatically know future defensive movements or hidden defensive assignments.

Coach diagnostic views may evaluate additional windows, but those evaluations must not improperly affect strict player decisions.

BB-DEC-006 — Situational decisions and deadlines

Preserve existing pressure handling and legitimate terminal outcomes.

A strict progression must not cause the quarterback to hold the ball indefinitely.

Account for:

* Down and distance.
* Conversion opportunities.
* Pressure.
* Authorized hot routes.
* Available outlets.
* Readiness timing.
* Progression exhaustion.
* Scramble opportunities.
* Throwaways where permitted.
* Sacks.
* Desperation decisions where explicitly authorized.

Fourth-down conversion logic must remain meaningful.

Do not give the quarterback unrestricted knowledge of unattended receivers merely because it is fourth down.

RPO mesh decisions and designed screens remain distinct decision systems.

BB-DEC-007 — Decision error classification

Eventually distinguish:

* Missing observations.
* Delayed recognition.
* Misclassification.
* Incorrect choice.
* Premature commitment.
* Assignment discipline failure.
* Failed reassessment.
* Physical execution failure.
* External contact.
* Correct decision with unsuccessful outcome.

Do not introduce arbitrary mistake probabilities in this pilot.

Future mistakes should use deterministic, keyed variation associated with specific decision events, rather than independent random errors every simulation tick.

Diagnostic explanations must describe the actual model evidence, not invent human psychological states.

BB-DEC-008 — Determinism and compatibility

Preserve:

* Stable player and play IDs.
* Seeded outcomes.
* Historical replay behavior.
* Existing coach overrides.
* DOM-free simulation.
* Batch and full-film consistency.
* Practice scripts.
* Staff exports.
* Workspace backups.

Use bounded decision histories.

Diagnostic callbacks must receive detached data and must not change gameplay or random-roll consumption.

4. Existing source findings

Inspect dist/quarterback.js:

* readOrder
* buildReadPlan
* scoutWindows
* windowCoverage
* choosePass
* flightWindow
* breaksOnPass

Existing QB logic includes readiness timing, progression index, periodic scans, hot answers, situational decisions, clear-window overrides and late fallback.

The current implementation uses approximately 0.105-second scan intervals and 0.17/0.25-second next-read timing with seeded variation.

These are existing simulation assumptions, not validated human reaction times.

The clear-window and late-play branches can select receivers outside the current progression.

This is a legitimate hybrid coaching approach. Do not classify it as a bug solely because another coaching philosophy is possible.

Inspect dist/man-coverage.js:

The BB-FI-03A coverage v17 pilot maintains delayed observed movement through the existing position ring.

Preserve its behavior and historical version compatibility.

Do not add a redundant generic reaction delay.

Inspect dist/coverage.js:

* declare
* commit
* readCoverage
* matchPlayCall

Existing release classifications, match locks and wheel adjustments already represent useful forms of recognition and commitment.

Do not migrate those systems during this pilot.

Inspect dist/run-fits.js, dist/rpo.js and dist/simulation.js for existing decision timing, flow persistence, green-dog confirmation, assignment release and mesh decisions.

Document dependencies but do not rewrite those systems.

5. Initial implementation scope

Implement one bounded experimental improvement:

Optional strict quarterback progression for supported conventional quick-game and dropback passing concepts.

Preserve existing hybrid behavior as the default.

Do not implement all four quarterback philosophies in this task.

Do not undertake:

* Global reaction-system migration.
* Full player perception redesign.
* New physical movement engine.
* New athlete-rating system.
* Complete communication system.
* Comprehensive RPO redesign.

First characterize the existing QB behavior using controlled fixtures.

Determine whether selection can be separated from the current full-window evaluator without disrupting existing mechanics.

If safe, implement the strict policy.

If the change requires a substantial architecture rewrite, stop at the audit, reproducible fixtures and proposed migration.

Do not manufacture an implementation merely to satisfy the request.

6. Strict progression inputs

Include, where appropriate:

* Current game situation.
* Own called progression.
* Eligible route IDs.
* Selected policy and version.
* Current progression index.
* Readiness and scan timing.
* Current permitted observation data.
* Current evaluated read.
* Authorized alerts and hot candidates.
* Available pressure evidence.
* Prior decision state.
* Simulation tick.
* Deterministic seed.

Missing information must remain unknown.

Do not silently replace unavailable information with unrestricted opponent state.

A full-field diagnostic window evaluator must not improperly influence strict progression selection, thresholds, timing, fallback or RNG.

Audit remaining hidden-defender information dependencies in the existing scoring functions.

A selection-only improvement is not proof of complete causal QB perception.

7. Decision logic

Use the following conceptual order:

1. Preserve legacy and default hybrid behavior.
2. Verify the experimental policy is supported for the selected call.
3. If the ball has already been released, prohibit another decision.
4. Evaluate authorized emergency conditions where applicable.
5. If the next read is not permitted yet, continue existing pocket behavior.
6. Evaluate the current permitted receiver.
7. If the receiver has a viable window and timing is appropriate, commit to the throw.
8. Otherwise, reject the receiver and advance according to the selected progression rules.
9. Do not evaluate the next normal read before its permitted time.
10. When pressure or progression exhaustion requires a final decision, use only authorized options.
11. Record the reason and decision timing.
12. Resolve the result through existing physical and outcome mechanics.

Maintain clear distinctions between:

* Policy decisions.
* Estimated viability.
* Actual ball release.
* Actual completion.
* Actual yardage.

Use existing thresholds where practical.

Do not invent scientifically validated reaction constants.

8. Hot reads and unsupported situations

An authorized hot answer is a response permitted by the offensive concept and protection system.

It is not unrestricted permission to evaluate every receiver.

If the current hot-read architecture cannot support strict progression without disrupting working protection behavior, explicitly exclude that situation from the experimental policy.

Do not silently fall back to hybrid behavior while claiming strict progression.

Preserve RPO and designed screen behavior.

Clearly identify when the experimental policy does not apply.

9. Required outputs

Where practical, record:

* Selected decision policy.
* Current receiver read.
* Permitted candidates.
* Rejected candidates.
* Observable cue.
* Cue availability time.
* Evaluation time.
* Commitment time.
* Reason for selection or rejection.
* Progression advancement.
* Authorized hot override.
* Final release time.
* Relevant situation.
* Missing or conflicting information.

Use existing Film and QB read-review interfaces where possible.

Do not undertake a major UI redesign.

If necessary, keep the first implementation fixture-controlled and experimental.

Clearly disclose that limitation.

10. Automated testing

The following 40 scenarios constitute the proposed acceptance and characterization matrix.

Implement those applicable to the pilot. Explicitly report deferred tests.

Use stable seeds, controlled observations, initial conditions and relevant player assignments.

For integrated tests, use both high-school hashes where appropriate.

Do not assume two stock plays create identical observations without verifying them.

1. First read viable; second more open. Strict selects first; hybrid remains unchanged.
2. First read rejected. Advance once without prematurely evaluating the next read.
3. Second read becomes permitted and viable. Allow selection.
4. Current read not ready; unrelated receiver open. Prohibit unauthorized bypass.
5. Two equally viable windows. Preserve deterministic progression order.
6. Coach changes receiver order. Respect the changed progression.
7. Previously rejected receiver opens later. Return only if policy permits.
8. Change hidden later-read window while current observations remain identical. Strict decision remains unchanged.
9. Change hidden opponent assignment while observations remain identical. Audit and isolate any remaining inappropriate dependency.
10. Missing current observation. Maintain unknown state and valid output.
11. Observation becomes available again. Reevaluate appropriately.
12. Observed pressure and authorized hot outlet. Permit justified hot response.
13. Pressure information is delayed. No premature reaction.
14. Pressure without authorized hot answer. Use permitted fallback or explicitly unsupported policy.
15. Authorized hot outlet is covered. Do not force an unjustified throw.
16. Third-and-5 with viable current conversion. Respect current progression.
17. Third-and-10 with short current read and viable later conversion. Advance only when permitted.
18. Fourth-and-10 with a short read followed by a conversion opportunity. Preserve conversion priority within policy.
19. Fourth-and-long with no viable target and closing pressure. Preserve legitimate terminal choices.
20. Exhausted progression. No indefinite holding or infinite loop.
21. Ball already released. Prohibit a second throw.
22. Repeated identical scan inputs. No duplicate commitment or progression advance.
23. Diagnostic callback enabled versus disabled. Identical gameplay.
24. Strict selected for an unsupported RPO or designed screen. Preserve existing behavior and disclose policy exclusion.
25. Linebacker facing matched run/play-action observations. No premature decision divergence.
26. Counter with misleading backfield flow. Preserve selected guard-first or other coaching policy.
27. Alternating weak flow cues followed by stable evidence. Characterize commitment and oscillation.
28. Palms out-and-up. Preserve vertical help and appropriate reassessment.
29. Green-dog check-release. Preserve observed pickup confirmation.
30. Back releases after green-dog commitment. Characterize peel and recovery behavior.
31. Offensive line double-team exchange. Preserve ownership until help is ready.
32. Defender changes decision while moving away from target. Separate new intent from physical recovery.
33. Mirrored high-school hash fixtures. Verify appropriate mirrored policy behavior.
34. Archived replay versions. Preserve historical results and frames.
35. Existing hybrid default. Verify no unintended behavior change.
36. Save, import, replay pin, drive, backup and staff export. Preserve selected policy or explicitly report unsupported behavior.
37. Full-film versus batch simulation. Verify decision and result consistency.
38. Invalid policy or empty progression. Safe finite behavior.
39. Performance and bounded memory. Compare against the existing baseline.
40. Positive control: change the actual observed current read from covered to viable. The strict policy must respond when permitted.

For every implemented test report:

* Initial conditions.
* Relevant observations.
* Expected decisions.
* Prohibited behavior.
* First available cue.
* First decision divergence.
* Pass/fail result.

Cases 25–32 cover broader future decision-system contracts. Do not migrate unrelated subsystems merely to satisfy them.

Do not claim all 40 tests pass unless actually executed.

11. Regression requirements

Run applicable focused tests, npm run verify and npm run bench.

Preserve:

* BB-FI-03A man perception.
* Existing match coverage.
* Run fits and pursuit.
* Existing blocking/protection.
* RPO give, keep and throw behavior.
* Existing QB hot and third-down logic.
* Coach overrides.
* Historical replays.
* Saved plays and practice workflows.
* Worker simulation.
* Offline operation.

Compare measured performance under comparable conditions.

Investigate a median performance regression above 10 percent as a proposed engineering threshold, not an independently validated iPad limit.

Add appropriate replay versioning or compatible policy metadata for behavior changes.

Historical records without the new policy must retain their historical behavior.

12. Owner visual verification

Provide a simple review fixture demonstrating:

A. Current hybrid policy versus strict progression with an acceptable first read and a more attractive later read.

B. A covered first receiver followed by an open second receiver.

C. A legitimate authorized hot answer.

D. A fourth-down decision.

Use the same seeds and comparable setups.

Show why each decision occurred in the existing Film or QB review tools.

Do not use completion percentage or yardage alone to establish correct quarterback intelligence.

13. Research references

Team-sport decision-making systematic review:
https://pmc.ncbi.nlm.nih.gov/articles/PMC8156213/

Collegiate football response impulse-control research:
https://pubmed.ncbi.nlm.nih.gov/30186200/

Collegiate football directional reaction-control research:
https://pubmed.ncbi.nlm.nih.gov/33344974/

Spencer Leno, high-school guard-to-near-back linebacker read:
https://www.xandolabs.com/the-lab/position-groups/linebackers/defending-run-game-linebackers/drilling-the-guard-to-near-back-read-progression-for-ilbs/

USA Football, progression passing:
https://blogs.usafootball.com/blog/6127/here

USA Football, quarterback eyes, feet and timing:
https://blogs.usafootball.com/blog/6664/footballdevelopment.com

AFCA, RPO decision rules:
https://www.afca.com/one-word-rpo-calls/

Recognition-primed decision-making in sports:
https://pmc.ncbi.nlm.nih.gov/articles/PMC9252097/

These references establish useful coaching and cognitive principles. They do not establish universal high-school reaction-time values or calibrated error probabilities.

14. Completion report

Save this specification under:

docs/football-intelligence/handoffs/BB-FI-04A-CODEX.md

Update the intelligence progress record without overwriting newer implementation evidence.

Report:

1. Existing behavior.
2. Confirmed findings.
3. Coaching philosophy choices.
4. Implementation completed.
5. Mechanics preserved.
6. Tests passed, failed and deferred.
7. Historical replay compatibility.
8. Performance.
9. Owner visual verification instructions.
10. Remaining limitations.
11. Current branch and commit.
12. Recommended next engineering task.

Distinguish software verification from independent football validation.

Preserve the current engineering roadmap and physical iPad, offline and printing release gates.

Do not merge, deploy or begin the next intelligence chapter without my authorization.

Complete this as one bounded, carefully tested improvement to Blitz Board.
