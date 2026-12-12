BLITZ BOARD FOOTBALL INTELLIGENCE

BB-FI-05A v1.0.0 — Individual Athlete Attributes, Performance and Fatigue Foundations

This specification was developed by my separate football intelligence research department.

Your responsibility is engineering, implementation, testing and documentation.

Preserve all existing working functionality. Do not rebuild Blitz Board or unnecessarily repeat completed football research.

1. Engineering baseline

Repository: CrossDogBlitz2026/Blitz-board-

Development branch: codex/practice-period-packs

Latest repository-reported progress:

* Application version: 0.27.0
* Coverage version: 17
* Default run-fit version: 11
* Experimental run-fit version: 12
* Blocking version: 8
* Default play version: 6
* Experimental strict QB play version: 7
* Passing automated tests: 502
* Static asset checks: 70
* Standard formation matchups: 9,672

The research department confirmed repository documentation for:

* BB-FI-03A ordinary man-coverage perception.
* BB-FI-02A experimental pursuit and force recovery.
* BB-FI-04A experimental strict QB progression.

BB-FI-06A implementation remains unconfirmed.

Verify actual HEAD before proceeding. Preserve subsequent development.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant intelligence specifications.

2. Objective

Create the foundation for representing individual football athletes with distinct abilities.

Separate:

* Physical athletic ability.
* Football intelligence.
* Position-specific technique.
* Experience and consistency.
* Temporary fatigue and recovery.
* Tactical assignment.
* Actual execution.
* Play outcome.

Do not use a universal overall rating to determine player performance.

Do not invent scientifically validated high-school athlete ratings.

The first implementation must be a small, experimental individual athlete profile pilot.

3. Permanent football intelligence requirements

BB-ATH-001 — Athlete identity

A physical athlete is not the same as a tactical player slot.

Distinguish:

* Stable athlete ID.
* Tactical slot ID.
* Offensive or defensive side.
* Current position.
* Called assignment.
* Profile revision.
* Display label.

Preserve existing stable tactical player IDs.

The same physical athlete may play running back on offense and linebacker on defense during different snaps.

Do not duplicate the same physical athlete in two active slots during one snap.

Substitutions must eventually change the athlete occupying a tactical slot without destroying the play or its assignments.

The existing RB slot may represent a wide receiver in Empty formations. Do not infer physical identity solely from the tactical slot.

BB-ATH-002 — Physical attributes

Design the architecture to eventually distinguish:

* Maximum running speed.
* Acceleration.
* Deceleration.
* Directional-change ability.
* Movement technique.
* Balance.
* Strength.
* Blocking anchor.
* Contact recovery.

These attributes must remain independently configurable.

Preserve the physical movement requirements established in BB-FI-02A.

BB-ATH-003 — Cognitive attributes

Eventually distinguish:

* Recognition.
* Attention.
* Anticipation.
* Observation and response latency.
* Decision-making.
* Assignment discipline.
* Susceptibility to misleading cues.
* Reassessment.
* Recovery after incorrect decisions.
* Familiarity with installed coaching systems.

An intelligent player must not automatically become faster.

A faster player must not automatically recognize football situations sooner.

Preserve the causal perception requirements of BB-FI-03A and decision requirements of BB-FI-04A.

Do not introduce arbitrary recognition-error probabilities during this pilot.

BB-ATH-004 — Position-specific technique

Future profile categories should support:

Quarterback:

* Arm strength.
* Throwing accuracy at different depths.
* Release technique.
* Pocket movement.
* Pressure recognition.
* Progression discipline.

Wide receiver:

* Release.
* Route execution.
* Directional changes.
* Separation.
* Catching.
* Contested catches.

Running back:

* Vision.
* Patience.
* Cutting.
* Ball security.
* Pass protection.

Tight end:

* Blocking.
* Release.
* Route execution.
* Catching.

Offensive line:

* First-step ability.
* Anchor.
* Hand technique.
* Lateral movement.
* Pass protection.
* Combination-block timing.

Defensive line:

* First step.
* Strength.
* Rush technique.
* Block shedding.
* Gap discipline.

Linebacker:

* Run recognition.
* Pursuit.
* Coverage movement.
* Tackling.
* Block avoidance and shedding.

Cornerback:

* Press.
* Leverage.
* Route recognition.
* Hip transitions.
* Recovery.

Safety:

* Range.
* Anticipation.
* Coverage discipline.
* Pursuit angles.
* Tackling.

Do not activate ratings unless a corresponding supported and tested mechanic exists.

Clearly distinguish active attributes from future placeholders.

BB-ATH-005 — Attribute provenance

Every configurable trait should eventually support an appropriate source classification:

* Existing archetype assumption.
* Measured performance.
* Coach assessment.
* Synthetic experiment.
* Unknown.

Keep raw measurements separate from derived simulation parameters.

Preserve appropriate measurement context, including:

* Units.
* Measurement date where known.
* Testing method.
* Position context.
* Relevant uncertainty.
* Mapping version.

A 40-yard dash time does not directly establish maximum running speed.

Sprint splits can inform acceleration and average segment speed, but they do not uniquely establish the complete movement curve.

Do not convert strength, height, body mass or sprint time directly into football intelligence, tackling skill or guaranteed blocking success.

Do not substitute NFL combine measurements for high-school defaults.

BB-ATH-006 — Baseline and temporary condition

Distinguish:

* Installed archetype.
* Individual profile.
* Resolved baseline ability.
* Temporary performance condition.
* Seeded execution variation.

Do not permanently mutate baseline ability because of temporary fatigue.

Do not apply the same attribute multiplier more than once.

Preserve existing explicit coach overrides.

Document precedence where individual profile settings conflict with existing controls.

BB-ATH-007 — Deterministic variation

Preserve existing seeded variation.

Do not introduce new random rolls simply because profiles exist.

Do not generate unrelated random errors on every simulation tick.

Changing an athlete’s display name or anonymous identifier must not change the simulation when the resolved parameters remain identical.

Preserve existing role/slot-based random keys during this pilot for comparable seeded experiments.

BB-ATH-008 — Historical compatibility

Historical film must preserve the athlete parameters used when the film was originally recorded.

Do not resolve archived film against a mutable current athlete profile.

A later profile edit must not change an earlier pinned replay.

Store an immutable resolved profile snapshot and compatible version metadata where supported.

An old setup without individual athlete profiles must retain its original behavior.

4. Existing source findings

Inspect dist/defense-personnel.js.

The existing engine defines defensive position archetypes, including different speed and anchor parameters.

These are current simulation assumptions, not independently calibrated athlete measurements.

Inspect dist/simulation.js:

* makeOffense
* makeAthlete
* simulate
* Movement execution and contact branches.

The existing makeAthlete speed expression is approximately:

speed = player.speed * (1 + variation(key + “:speed”) * .104)

The existing block-grade expression is approximately:

blockGrade = variation(key + “:block”) * .47 + position anchor

With variation ranging from approximately -0.5 to 0.5, these expressions allow up to approximately 5.2% speed variation and 0.235 grade variation in either direction.

These are mathematical descriptions of existing model behavior, not calibrated human performance distributions.

Preserve these mechanisms.

Inspect dist/man-coverage.js.

The existing BB-FI-03A man observation system uses approximately:

* 0.19-second linebacker delay.
* 0.12-second other defender delay.
* Approximately 11 and 7 ticks respectively at 60 Hz.

The existing movement-history ring is sized around the current maximum delay.

If configurable delays are introduced, calculate sufficient bounded capacity before allocating the ring.

Retain the preceding sample where required for diagnostic displacement.

Do not access future samples.

Do not reintroduce the previously corrected hidden blocking-status shortcut.

Inspect dist/run-fits.js.

Preserve existing default and experimental pursuit systems.

Do not migrate them during this profile pilot.

Inspect dist/quarterback.js.

Defender speed affects existing throwing-window estimates.

Audit how an individual speed override could affect these estimates and other consumers.

Do not silently introduce hidden opponent profile information into migrated player decisions.

Inspect dist/series.js.

The inspected path creates separately simulated snaps.

No persistent individual workload ledger was established in that path.

Inspect practice, replay, saved-play, worker, backup and staff-export validation.

5. Initial implementation scope

Implement one bounded, optional, synthetic individual athlete profile for supported ordinary man-coverage defenders.

The initial active profile attributes are:

1. Ordinary man-coverage movement-speed budget factor.
2. Ordinary man-coverage observation delay.

These two traits must work independently.

Use an existing reproducible ordinary man-coverage fixture, preferably Four Verticals against Cover 1, or an equivalent existing review.

Prefer a defender tracking a receiver through the coverage v17 movement-history system.

Exclude initial fixtures involving unsupported or overriding behaviors such as:

* Back-man special rules.
* Active press or chuck.
* Green-dog assignments.
* Explicit drawn movement paths.
* Other incompatible assignment states.

Do not implement:

* Complete athlete-rating UI.
* Real student rosters.
* Cloud-based athlete records.
* Full fatigue gameplay effects.
* New tackling mechanics.
* Global acceleration migration.
* Global recognition probabilities.
* Automatic roster selection.

If the existing code already contains equivalent functionality, preserve it and add characterization tests rather than duplicating it.

If safe profile persistence or movement integration requires substantial redesign, stop at the audit, controlled experimental fixtures and migration proposal.

6. Experimental parameter controls

Use synthetic test values rather than claiming measured high-school ratings.

Suggested movement-budget factors:

* 0.85
* 1.00
* 1.15

Proposed engineering bounds:

* 0.75 to 1.25.

Suggested observation delays:

* 7 ticks.
* 18 ticks.

Proposed experimental bounds:

* 1 to 30 ticks.

These are configurable simulation controls, not scientifically validated athlete limits.

The neutral profile must reproduce existing behavior exactly.

A profile with a factor of 1.00 and inherited observation delay must not change existing film or outcomes.

Observation delay is an abstraction of delivered information timing. It is not a complete measurement of human recognition and response.

Do not apply an additional generic reaction delay to the existing delayed observation.

Limit the speed adjustment to the explicitly supported ordinary man-coverage locomotion behavior unless all additional consumers have been audited.

Do not claim whole-player physical customization when only a specific movement subsystem is affected.

Preserve existing contact and movement precedence.

If another assignment or physical state overrides the supported profile behavior during a snap, record that transition and preserve the existing rule.

7. Suggested profile structure

Use existing architecture and naming conventions where possible.

The profile contract should support:

* Anonymous athlete ID.
* Profile schema version.
* Immutable profile revision.
* Supported position or scope.
* Attribute values.
* Attribute source classifications.
* Tactical slot binding.
* Resolved simulation parameters.
* Explicit experiment selection.
* Appropriate replay compatibility metadata.

Missing attributes should explicitly inherit existing defaults.

Invalid profile references must be rejected or clearly identified as unprofiled.

Do not silently substitute unintended values.

Validate:

* Finite numbers.
* Supported parameter bounds.
* Known tactical slots.
* Unique athlete identities.
* Valid profile revisions.
* Supported schema versions.
* Reasonable payload sizes.

Do not store real student names, dates of birth, medical records or injury information in experimental fixtures.

Use synthetic identifiers and aliases.

Do not build real student-data collection or sharing functionality during this pilot.

8. Fatigue and recovery foundations

Fatigue is a future experimental subsystem.

This chapter establishes the requirements, not calibrated gameplay penalties.

Separate:

* Baseline athletic ability.
* Short-term repeated-effort capacity.
* Accumulated physical workload.
* Recovery.
* Potential cognitive fatigue.

Future workload tracking should consider:

* Stable physical athlete ID.
* Participation in each snap.
* Actual live-play duration.
* Distance traveled.
* Acceleration and deceleration.
* Blocking engagement time where available.
* Contact events where available.
* Explicit elapsed recovery time.

Running distance alone must not represent total effort.

A lineman can exert substantial effort while moving only a short distance.

A two-way player must eventually retain workload history across offensive and defensive snaps.

A substituted player must not continue accumulating active workload while resting.

Distinguish independent practice repetitions from an explicitly continuous drive or game context.

Independent batch simulations must remain independent.

Running a comparison must not secretly accumulate player fatigue across different seeds.

Replaying, scrubbing, exporting or retrying an already completed snap must not charge its workload again.

Use unique snap IDs and deterministic accounting.

Missing recovery time must remain unknown or be explicitly supplied as a scenario assumption.

Do not infer recovery from:

* CPU processing time.
* Animation playback speed.
* Game clock alone.
* An arbitrary hidden default.

A future hypothetical normalized workload model could use:

1. Accumulate work into a bounded state.
2. Reduce that state according to elapsed recovery.
3. Apply a separately calibrated relationship between temporary state and physical ability.

An exponential recovery function may be investigated as an engineering abstraction.

Do not invent physiological constants.

Do not implement gameplay fatigue penalties in this chapter.

Do not represent the model as medical readiness, injury prediction, heat-safety guidance or return-to-play clearance.

A pure synthetic workload-ledger contract and tests are acceptable if they do not affect current gameplay.

9. Required diagnostic outputs

For the selected pilot, report where practical:

* Athlete ID.
* Tactical slot.
* Profile revision.
* Selected profile scope.
* Whether the profile is active.
* Base movement parameter.
* Resolved movement parameter.
* Seeded realized value where applicable.
* Observation delay.
* Observation timestamp.
* Cue availability timestamp.
* Decision timestamp.
* Desired movement.
* Actual movement.
* Relevant physical limitation.
* Reason an override became active.

Use existing Film and practice review tools where possible.

Do not introduce a major new UI.

Diagnostic callbacks must receive detached data.

Diagnostics must not change gameplay or random-roll consumption.

Use bounded storage.

10. Proposed automated acceptance tests

Use controlled synthetic fixtures, identical seeds and explicit initial conditions.

Prefer both high-school hashes where appropriate.

Use seed zero and at least one nonzero seed.

For causal timing tests, provide a controlled receiver movement change at tick 20.

The following 40 scenarios constitute the proposed acceptance and characterization matrix.

1. No profile: preserve existing historical behavior exactly.
2. Neutral profile: preserve existing current behavior exactly.
3. Movement factor 0.85 versus 1.15 with identical observation delay: verify independent physical effect.
4. Delay of 7 versus 18 ticks with equal speed: a cue at tick 20 becomes available at tick 27 versus 38.
5. Cross-test movement factors and delays: no hidden overall rating.
6. Two defenders tracking the same receiver with different delays: correct independent observations.
7. Maximum supported delay and repeated ring wraparound: valid bounded history.
8. Missing delay: inherit and identify existing default.
9. Missing or invalid observation: safe unknown state, no future-information fallback.
10. Identical observed movement with a changed hidden blocking flag: preserve causal behavior.
11. Different anonymous athlete identifiers with identical resolved traits: identical seeded gameplay.
12. Different seed with the same profile: preserve existing deterministic variation.
13. Reordered profile records: identical resolution and behavior.
14. Same athlete assigned to two simultaneous tactical slots: reject duplication.
15. Different athletes with identical display labels: preserve distinct identities.
16. Unknown slot or profile reference: reject or explicitly identify unsupported mapping.
17. Invalid parameters, schema or oversized input: safe validation.
18. Conflict with explicit coach movement override: preserve documented precedence.
19. Unsupported back-man, press, green-dog or drawn assignment: preserve existing behavior and identify inactive scope.
20. Transition from ordinary man to contact or pass-break behavior: preserve existing precedence.
21. Identical observed route prefix with different hidden future route: no early decision divergence.
22. Profile edited after film is pinned: old replay retains original resolved values.
23. Historical coverage v16 and earlier replay: preserve original behavior.
24. Practice import/export: preserve profile snapshot and version or clearly reject unsupported portability.
25. Saved play, drive, workspace backup and staff export: preserve compatibility and minimize unnecessary identifiers.
26. Full-film versus headless and worker simulation: identical decisions and results.
27. Diagnostics enabled versus disabled: identical gameplay.
28. Mirrored high-school hashes: appropriate equivalent behavior.
29. Invalid sprint measurements or inconsistent timing methods: no fabricated athletic parameters.
30. Hypothetical continuous workload ledger: same athlete plays offense and defense, accumulates each unique snap once.
31. Two athletes rotate through one tactical slot: preserve separate workload.
32. Replay or retry of the same snap: no duplicate workload.
33. Independent practice and batch repetitions: fresh state, no fatigue carryover.
34. Higher hypothetical workload or longer recovery: verify bounded and directionally consistent accounting.
35. Missing recovery interval: unknown or explicit scenario assumption.
36. Blocking engagements versus stationary noncontact activity: do not treat distance as complete workload.
37. Hypothetical fatigue and recovery: baseline attributes remain unchanged.
38. Existing pursuit, strict QB, coverage, RPO and blocking fixtures: preserve behavior outside pilot scope.
39. Representative performance and long-delay memory tests: verify bounded resource use.
40. Positive control: changing the actual observable cue or supported movement parameter produces the appropriate response.

For each applicable test, record:

* Initial conditions.
* Relevant athlete attributes.
* Called assignment.
* Observation availability.
* Expected decision.
* Expected movement.
* Prohibited behavior.
* First decision or physical divergence.
* Actual result.

Cases 29–37 are primarily future measurement and workload contracts. Implement pure contract tests where safe or explicitly defer them.

Do not introduce unrelated gameplay mechanics merely to satisfy these cases.

Do not claim all 40 tests passed unless they were actually executed.

11. Regression and compatibility

Preserve:

* Default simulation behavior.
* Existing player and play IDs.
* Coach overrides.
* Historical film.
* Coverage v17 perception pilot.
* Default run-fit v11.
* Experimental run-fit v12.
* Default hybrid QB v6.
* Experimental strict QB v7.
* Existing blocking and RPO mechanics.
* Practice scripts.
* Staff exports.
* Workspace backups.
* Offline operation.
* Worker simulations.
* Seeded reproducibility.

Use appropriate opt-in metadata and replay versioning.

Do not silently change historical behavior.

Run focused tests, npm run verify and npm run bench where applicable.

Compare performance under comparable conditions.

Investigate a median processing-time increase greater than 10% as a proposed engineering threshold, not a validated iPad release requirement.

Report simulated tick counts alongside processing times.

Keep existing physical iPad, offline and printing release gates outstanding.

12. Owner visual verification

Provide approximately six synthetic pinned review examples using comparable situations and seeds:

1. Existing baseline.
2. Neutral inherited profile.
3. Faster movement profile.
4. Slower movement profile.
5. Shorter observation delay.
6. Longer observation delay.

Use both high-school hashes in appropriate tests.

Show:

* Receiver movement.
* Cue delivery.
* Defender movement intent.
* Actual defender position.
* Effective movement parameter.
* Reason for the difference.

Do not use final yardage or completion percentage alone to establish correct athlete intelligence.

Explain how I can inspect the examples through existing Film or Practice controls.

13. Research references

High-school football combine normative data:

https://pubmed.ncbi.nlm.nih.gov/29489728/

High-school sprint split data:

https://pubmed.ncbi.nlm.nih.gov/30418328/

High-school position and grade differences:

https://pubmed.ncbi.nlm.nih.gov/29389695/

High-school versus elite combine participants:

https://pubmed.ncbi.nlm.nih.gov/30794113/

High-school football scrimmage movement demands:

https://pubmed.ncbi.nlm.nih.gov/28731979/

NCAA positional movement demands:

https://pubmed.ncbi.nlm.nih.gov/26382134/

American football work-to-recovery observations:

https://pubmed.ncbi.nlm.nih.gov/16503692/

Youth American football post-game recovery:

https://pubmed.ncbi.nlm.nih.gov/33900264/

Repeated-sprint fatigue review:

https://pubmed.ncbi.nlm.nih.gov/21780851/

Mental fatigue and sports skill review:

https://pubmed.ncbi.nlm.nih.gov/34648555/

NFL combine predictive validity systematic review:

https://pubmed.ncbi.nlm.nih.gov/37150872/

2026 NFL combine physical performance and draft prediction:

https://pubmed.ncbi.nlm.nih.gov/42641168/

USA Football offensive line film grading:

https://blogs.usafootball.com/blog/1559/building-an-offensive-line-a-simple-objective-solution-for-how-to-grade-and-evaluate-offensive-linemen

These sources support separating athletic attributes, football technique, workload and recovery.

They do not establish universally calibrated high-school athlete ratings, reaction times or fatigue coefficients.

Do not invent those values.

14. Completion requirements

Save this specification under:

docs/football-intelligence/handoffs/BB-FI-05A-CODEX.md

Save actual implementation findings and verification under:

docs/football-intelligence/BB-FI-05A.md

Update the football intelligence progress record and engineering documentation without overwriting newer evidence.

Report to me:

1. Existing athlete capabilities.
2. Confirmed limitations.
3. Changes implemented.
4. Active and inactive attributes.
5. Profile identity and versioning.
6. Actual tests executed and results.
7. Deferred tests.
8. Replay and export compatibility.
9. Performance measurements.
10. Owner visual verification instructions.
11. Remaining scientific and football limitations.
12. Current branch and commit.
13. Recommended next engineering task.

Distinguish synthetic model verification from actual athlete calibration.

Do not claim independent coaching validation unless it occurred.

Do not merge, deploy or begin the next intelligence chapter without my authorization.

Complete this as a bounded, carefully tested improvement to Blitz Board.
