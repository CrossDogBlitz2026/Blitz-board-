BLITZ BOARD FOOTBALL INTELLIGENCE

BB-FI-06A v1.0.0 — Communication and Assignment Exchanges

This specification was developed by my separate football intelligence research department.

Your responsibility is engineering, implementation, testing and documentation.

Preserve all existing working functionality. Do not rebuild Blitz Board or unnecessarily repeat completed football research.

1. Engineering baseline

Repository: CrossDogBlitz2026/Blitz-board-

Development branch: codex/practice-period-packs

Latest inspected source:

* Application version: 0.27.0

* Coverage version: 17

* Default run-fit version: 11

* Experimental opt-in run-fit version: 12

* Blocking version: 8

* Play version: 6

* Repository-reported passing automated tests: 484

* Standard formation matchups: 9,672

* Additional experimental run-fit matchups: 7,488

The research department confirmed repository documentation for the BB-FI-03A ordinary man-coverage perception pilot and BB-FI-02A experimental pursuit pilot.

BB-FI-04A implementation remains unconfirmed.

Verify actual HEAD before proceeding. Preserve subsequent work and any newer specifications.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant football intelligence specifications.

2. Objective

Improve the coordination of simulated teammates.

Develop a foundation for:

* Assignment exchanges.

* Coverage handoffs.

* Receiver distribution.

* Blocking transfers.

* Shared coaching rules.

* Teammate availability.

* Communication.

* Assignment conflicts.

* Physical readiness.

* Failed exchanges.

* Explainable team coordination.

The simulation must distinguish between what a player knows, what a teammate intends, what has been communicated and what has actually been physically executed.

Do not automatically repair every uncovered receiver or run gap.

Legitimate scheme weaknesses, overloads, physical failures and assignment breakdowns must remain possible.

3. Permanent football intelligence rules

BB-COM-001 — Sources of team coordination

Players may coordinate through:

1. Shared installed coaching rules.

2. Explicit communication.

3. Observable teammate movement and leverage.

Do not require a verbal message for every automatic exchange.

An installed automatic exchange may occur when both players independently possess appropriate evidence and follow compatible rules.

Do not automatically grant players knowledge of private teammate decisions or hidden opponent assignments.

The authoritative engine may retain full world information for physics and diagnostics, but player decision logic must respect BB-FI-03A.

BB-COM-002 — Responsibility classifications

Distinguish:

* Called assignment.

* Current responsibility.

* Attention or focus.

* Man-coverage lock.

* Zone responsibility.

* Temporary carry.

* Deep cap.

* Bracket assistance.

* Transfer request.

* Transfer acceptance.

* Committed responsibility.

* Physical readiness.

* Actual execution.

* Outcome.

Two defenders may intentionally bracket one receiver.

Two blockers may intentionally double-team one defender.

Do not classify these legitimate overlaps as errors.

Zone defenders are not required to maintain exclusive man assignments on every receiver.

BB-COM-003 — Transfer requirements

An assignment exchange must follow the installed coaching rule.

Where appropriate, distinguish:

1. Recognizing the need for help.

2. Identifying an eligible teammate.

3. Requesting or initiating the exchange.

4. Confirming teammate availability.

5. Establishing appropriate physical leverage.

6. Transferring responsibility.

7. Reassessing the situation.

A requested exchange is not necessarily successful.

A teammate accepting responsibility does not prove he has physically reached the necessary position.

Do not credit unavailable, occupied, blocked or unreachable players with successful execution.

The original player should retain his responsibility within the authorized carry limits until a legitimate exchange or normal release condition occurs.

Do not impose a universal rule requiring zone defenders to chase receivers indefinitely.

If a player cannot maintain coverage or a run fit, expose the actual weakness.

BB-COM-004 — Exchange lifecycle

Support equivalent existing logic or a reusable conceptual lifecycle:

* Idle.

* Eligible.

* Proposed.

* Accepted or reserved.

* Committed.

* Cancelled.

* Expired.

* Failed.

* Terminal.

These states are engineering abstractions, not claims about literal verbal exchanges or human cognition.

Automatic installed exchanges may combine stages within one decision tick when justified.

Do not add arbitrary reaction delays.

Prevent:

* Two conflicting transfers reserving the same exclusive assignment.

* Duplicate commitment from repeated messages.

* Stale messages affecting a newer assignment.

* A player relinquishing an assignment before its release conditions are satisfied.

* Instantaneous movement caused by assignment changes.

* Unexplained transfers after the play is dead.

Use stable player IDs, deterministic priority rules and bounded state.

Where practical, evaluate competing decisions against a consistent snapshot before committing changes.

Do not let arbitrary array iteration order determine assignment ownership.

BB-COM-005 — Defensive coverage communication

Recognize different coverage philosophies.

A. Locked man:

* Maintain the named receiver.

* Do not automatically switch against crossing routes.

* Permit exchanges only when the installed rule authorizes them.

B. Banjo:

* Two defenders coordinate two receivers.

* Divide releases according to the called rule, such as first inside and first outside.

* Both vertical, both inside, both outside and unclear releases require specific fallback rules.

* Do not anticipate future pivots or double moves.

* Correct execution can still produce unfavorable leverage.

C. Bunch Box:

* Typically four defenders distribute three receivers.

* Preserve its distinct underneath and deep responsibilities.

* Do not treat it as interchangeable with Banjo.

D. Rip/Liz:

* Preserve underneath carries and hook exchanges.

* Do not abandon a crossing receiver solely because he approaches another zone.

* Respect the installed carry limits, teammate availability and other threats.

E. Palms, Poach and Special:

* Preserve existing match rules.

* Maintain appropriate deep protection.

* Distinguish shading a receiver from assuming a man lock.

* Preserve late wheel and multiple vertical safeguards.

* Release help only when the installed conditions are satisfied.

Do not implement all these coverage systems in this task.

BB-COM-006 — Offensive line exchanges

Preserve existing protection and run-blocking mechanics.

For defensive twists and stunts:

* Recognize relevant movement.

* Distinguish penetrator and looper.

* Respect selected man, half-slide and full-slide protection.

* Preserve compatible blocking levels.

* Require actual contact or appropriate leverage where the existing protection rule requires it.

* Do not transfer an engaged block to a distant teammate.

* Do not clone physical contact.

For combination blocks:

* Preserve the down-lineman responsibility.

* Allow the designated blocker to climb when the installed release rule is satisfied.

* Do not abandon a down defender merely because a linebacker becomes threatening.

* Preserve stay-on-double and explicit coaching overrides.

Preserve intentionally unblocked option defenders.

The protection point or Mike declaration is a blocking reference and does not necessarily identify the literal middle linebacker.

BB-COM-007 — Run-fit coordination

Preserve distinctions between:

* Force.

* Spill.

* Alley.

* Cutback.

* Dive responsibility.

* Quarterback responsibility.

* Pursuit.

When force is lost, an authorized alley or support defender may attempt replacement.

Do not credit successful replacement before the player establishes appropriate physical leverage.

If the replacement becomes blocked or the runner cuts inside, reassess under the installed scheme.

Preserve existing force recovery and backside discipline.

Scrape exchange is an installed division of responsibilities, not advance knowledge of the quarterback’s hidden give/keep decision.

BB-COM-008 — Conflict priorities

For the selected pilot, respect:

1. Terminal play state.

2. Applicable explicit assignments and coach overrides.

3. Installed scheme-specific responsibilities.

4. Existing vertical, leverage and run-fit protections.

5. Authorized assignment transfers.

6. Ordinary positioning decisions.

Emergency overrides are permitted only when the selected rules authorize them.

Do not use a global best-action score to disregard mandatory assignments.

Record genuine conflicts instead of automatically correcting them.

Keep teaching behavior predictable.

Keep realistic mistakes and communication errors configurable in future work rather than introducing arbitrary random failures now.

Diagnostic mode must not change gameplay.

4. Existing source findings

Inspect dist/coverage-reads.js:

* assignWalls

* wallCanTake

* recordRead

* recordPass

* readZoneAssignments

* readPoach

* readWheelHelp

The existing assignWalls logic already considers previous focus, claimed threats, recipient availability and reachability.

Rip/Liz can retain a crosser through the overlap when the other hook defender is unavailable.

The current implementation can establish recipient focus and record a handoff within the same update.

Investigate whether this is a legitimate shared-rule exchange or creates an inappropriate information dependency.

Do not assume it is a bug before reproducing an incorrect behavior.

The recordPass function deduplicates exchange events using source, recipient and receiver identifiers.

Determine whether a later genuine exchange involving the same participants can be distinguished in diagnostics without generating duplicate events.

Inspect dist/coverage.js:

* matchPlayCall

* readCoverage

* commit

* Legacy exchange logic.

Preserve existing match locks, wheel handling and historical versions.

Inspect dist/man-coverage.js:

Preserve BB-FI-03A coverage v17 delayed movement observations.

Do not add an unnecessary duplicate reaction delay.

Inspect dist/protection.js:

* passOff

* Twist pickup logic.

* scanForHelp

* Contact and helper readiness.

Inspect dist/run-blocking.js:

* Combination planning.

* calledClimber

* Shoulder fit.

* Combination release rules.

Inspect dist/run-fits.js:

* readSpillSupport

* readPerimeterSupport

* scrapeExchangeGoal

* Force recovery and pursuit.

Preserve default run-fit v11 and experimental opt-in v12.

Inspect dist/motion.js for existing motion adjustment behavior.

Full pre-snap communication and formation-check messaging remain future work.

5. Initial implementation scope

Implement one bounded improvement involving the existing Rip/Liz underneath hook-to-hook crosser exchange.

Do not rewrite the coverage engine.

Do not build a universal messaging system.

Do not implement new Banjo coverage controls in this task.

Do not globally migrate blocking and run-fit exchanges.

First characterize the current hook exchange using controlled fixtures.

Determine:

* When the crosser becomes eligible for transfer.

* Which player currently owns the responsibility.

* When the recipient becomes available.

* Whether the recipient is physically capable of taking the receiver.

* Whether the original defender releases appropriately.

* Whether an actual coverage gap is exposed.

* Whether the decision depends on information unavailable to the relevant player.

* Whether competing threats produce conflicting ownership.

* Whether the result depends on arbitrary iteration order.

Add a bounded reusable exchange trace where practical.

Fix only a reproducible current-path problem.

If existing behavior is correct, preserve it and add appropriate characterization and regression tests.

If a safe correction requires substantial architectural changes, stop at the audit, reproducible fixtures and proposed migration.

Do not manufacture a change simply to satisfy the specification.

6. Pilot inputs

Where applicable, use:

* Source player ID.

* Recipient player ID.

* Receiver ID.

* Current scheme and rule version.

* Current assignment.

* Responsibility type.

* Current assignment revision or epoch.

* Delivered observations.

* Observation timestamps.

* Current local decision state.

* Relevant teammate availability.

* Observed movement.

* Relevant leverage.

* Permitted carry limits.

* Current blockers or physical restrictions.

* Simulation tick.

* Deterministic seed if necessary.

Missing or uncertain information must remain unknown.

Do not silently substitute unrestricted hidden state.

Use existing timing and geometric thresholds unless a specific reproduced problem requires a change.

Existing thresholds are model assumptions, not measured universal football constants.

7. Pilot decision logic

Conceptual sequence:

1. Read available evidence.

2. Determine whether the current scheme permits an exchange.

3. Identify eligible recipients.

4. Reject incompatible, occupied, blocked or unreachable recipients.

5. Resolve competing proposals deterministically.

6. Establish acceptance or reservation where applicable.

7. Verify physical readiness and the installed release rule.

8. Commit the compatible responsibility changes.

9. Continue existing physical movement.

10. Reassess when new evidence arrives.

An automatic shared-rule exchange may commit in one decision cycle if the evidence permits it.

Do not force artificial verbal communication.

If a recipient becomes unavailable before commitment, cancel or reassess.

If the original player cannot carry the receiver, record the coverage weakness rather than providing artificial speed or unlimited coverage range.

8. Diagnostic outputs

Where practical, record:

* Exchange ID.

* Source and recipient.

* Receiver.

* Rule and version.

* Prior responsibilities.

* Proposed responsibilities.

* Current state.

* Reason for acceptance, rejection or cancellation.

* Available evidence.

* Observation and decision ticks.

* Physical readiness.

* Actual responsibility after the exchange.

* Intended movement.

* Relevant conflict or uncovered threat.

Distinguish:

* Attempted help.

* Accepted responsibility.

* Actual leverage.

* Completed transfer.

* Failed execution.

Record meaningful state changes rather than producing unlimited events every tick.

Use detached diagnostic data and bounded memory.

Diagnostic callbacks must not affect gameplay or random-roll consumption.

Reuse existing Film and Coverage review tools where possible.

9. Automated test matrix

The following 36 scenarios constitute the proposed acceptance and characterization matrix.

Use controlled fixtures with known assignments, positions, athlete abilities, observations, timestamps and seeds.

For integrated examples, prefer Empty Mesh against an installed Rip/Liz hook look, first-and-10 at own 35, on both high-school hashes.

Use an existing equivalent reproducible fixture where appropriate.

Tests 1–18 address the selected pilot. Tests 19–29 cover preservation and future characterization. Tests 30–36 address regression and compatibility.

1. Free, reachable recipient: authorized carry and successful exchange.

2. Recipient too distant: no false successful transfer.

3. Recipient blocked: retain permitted carry or expose actual weakness.

4. Recipient occupied by another higher-priority responsibility: preserve that responsibility.

5. Recipient locked in man coverage: prohibit unauthorized reassignment.

6. Missing receiver observation: maintain unknown state.

7. Identical observations with different hidden route endpoints: same migrated decision prefix.

8. Delayed observation: prohibit premature exchange.

9. Receiver settles in the overlap: apply appropriate sit/carry rule.

10. Receiver pivots back: reassess only after observable change.

11. Two crossers compete for one recipient: deterministic authorized priority.

12. Reverse candidate iteration: no unintended responsibility change.

13. Repeated identical exchange request: no duplicate commitment.

14. Later genuine exchange involving the same participants: distinguish the new event.

15. Recipient becomes blocked after accepting but before completion, if staged: cancel or reassess.

16. Original defender cannot physically maintain carry: expose the weakness.

17. Receiver leaves normal carry region: preserve scheme release conditions.

18. Positive control: previously unavailable helper becomes observably ready, permitting transfer.

19. Locked man versus optional future Banjo against crossing routes: distinguish philosophies.

20. Future Banjo both-vertical or same-direction releases: explicit fallback.

21. Bunch Box late wheel: preserve existing deep help.

22. Trips Poach helper occupied by a vertical: preserve cap and split logic.

23. Green-dog back releases: preserve existing peel rules.

24. Shift or motion after check: prevent stale adjustment and preserve explicit holds.

25. T/E stunt exchange with reachable versus unreachable helper: preserve protection safeguards.

26. Duo down defender not controlled: no premature climb.

27. Force replacement pending while original force remains effective: preserve actual edge ownership.

28. Replacement becomes blocked or runner cuts inside: preserve reassessment and alley return.

29. Scrape exchange give versus keep: preserve assigned dive and quarterback responsibilities.

30. Mirrored high-school hashes: equivalent behavior for appropriately mirrored setups.

31. Archived coverage versions and default/experimental run-fit versions: preserve historical behavior.

32. Diagnostics enabled versus disabled: identical gameplay.

33. Full-film versus headless and worker simulation: consistent decisions and results.

34. Saved plays, practice, drives, backups and staff export: preserve compatibility.

35. Invalid IDs, stale messages and terminal states: safe finite behavior.

36. Representative benchmarks: bounded memory and acceptable processing cost.

For each implemented test, report:

* Initial conditions.

* Relevant assignments.

* Observable events.

* Observation availability.

* Expected decisions.

* Expected movement.

* Prohibited behavior.

* First decision divergence where applicable.

* Pass or fail.

Explicitly identify deferred tests.

Do not claim all 36 were executed unless they actually were.

Do not migrate unrelated subsystems merely to satisfy future characterization tests.

10. Regression and compatibility

Preserve:

* Existing Rip/Liz behavior.

* Existing Palms, Poach, Special and Bunch Box behavior.

* Existing safety vertical protection.

* Existing green-dog and press mechanics.

* Existing QB decisions.

* Existing blocking and run fits.

* BB-FI-03A perception pilot.

* BB-FI-02A experimental pursuit behavior.

* Existing manual coaching overrides.

* Stable player and play IDs.

* Historical replays.

* Practice scripts.

* Staff exports.

* Workspace backups.

* Offline operation.

* Seeded simulation behavior.

If gameplay changes, use an appropriate replay version gate.

Historical records must retain historical behavior.

Run focused tests, npm run verify and npm run bench where applicable.

Investigate a median processing-time increase above 10 percent as a proposed engineering threshold, not a validated iPad performance requirement.

Preserve the current physical iPad, offline and printing release gates.

11. Owner visual verification

Provide a simple practice review containing approximately four to six pinned examples:

* Reachable, available hook defender.

* Hook defender too distant.

* Hook defender occupied or blocked.

* Mirrored high-school hash examples.

Use comparable situations and seeds.

Show:

1. Original crosser responsibility.

2. Movement into the overlap.

3. Whether help is available.

4. Whether the helper establishes appropriate leverage.

5. Whether the exchange occurs.

6. Whether the original defender retains or releases responsibility.

7. Any actual uncovered threat.

Use existing Film and Coverage review controls.

Do not treat pass completion, incompletion or final yardage alone as proof of correct football intelligence.

12. Research references

USA Football — Banjo coverage, rub concepts and offensive counters:

https://blogs.usafootball.com/blog/4177/rub-concepts-how-to-defend-them-and-how-offenses-can-counteract-it

USA Football — Coach Bartee, Quarters and Cover 7, Push and Switch:

https://blogs.usafootball.com/blog/7382/college-coach-details-quarters-coverage

The Scouting Academy — Banjo coverage:

https://scoutingacademy.com/itp-glossary-banjo-coverage/

USA Football — Offensive line communication and protection calls:

https://blogs.usafootball.com/blog/6591/the-qb-of-the-offensive-line

The Scouting Academy — Passing off twist games:

https://scoutingacademy.com/glossary-entry-passing-off-twist-games/

Isaac Sturgis, Guerin Catholic High School — On/Off option exchange:

https://www.xandolabs.com/the-lab/defense/game-planning/defending-specific-offensive-systems-and-concepts/using-on-and-off-calls-to-defend-option-in-odd-fronts/

Blaser and Seiler, 2019 — Shared knowledge and team communication:

https://pmc.ncbi.nlm.nih.gov/articles/PMC6365450/

The final study concerns youth soccer and provides indirect team-coordination evidence, not American football communication-time calibration.

These coaching resources demonstrate legitimate scheme variants. They do not establish one universal handoff rule.

Do not invent scientifically validated communication delays or error probabilities.

13. Completion requirements

Save this specification under:

docs/football-intelligence/handoffs/BB-FI-06A-CODEX.md

Save the actual implementation audit and verification record under:

docs/football-intelligence/BB-FI-06A.md

Update the relevant football intelligence progress record and engineering roadmap without overwriting newer evidence.

Report to me:

1. Existing working functionality.

2. Confirmed or disproven exchange problems.

3. Implemented changes.

4. Coaching assumptions.

5. Mechanics preserved.

6. Tests executed, passed, failed and deferred.

7. Historical replay compatibility.

8. Performance measurements.

9. Visual verification instructions.

10. Remaining limitations.

11. Current branch and commit.

12. Recommended next engineering task.

Do not claim independent coaching validation unless it occurred.
