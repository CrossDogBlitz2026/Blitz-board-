BLITZ BOARD FOOTBALL INTELLIGENCE

BB-FI-26A v1.0.0 — Coach-Customizable Football Intelligence

This specification was developed by my separate football intelligence research department.

Your responsibility is engineering, implementation, testing and documentation.

Preserve all existing working functionality. Do not rebuild Blitz Board or unnecessarily repeat completed football research.

1. Engineering baseline

Repository: CrossDogBlitz2026/Blitz-board-

Development branch: codex/practice-period-packs

Latest inspected repository progress:

* Application version: 0.27.0
* Coverage version: 18
* Default run-fit version: 11
* Experimental run-fit version: 12
* Blocking version: 8
* Default play version: 6
* Experimental strict QB play version: 7
* Repository-reported passing tests: 509
* Static asset checks: 70
* Standard formation matchups: 9,672
* Additional experimental run-fit matchups: 7,488

Confirmed repository documentation:

* BB-FI-03A ordinary man-coverage perception.
* BB-FI-02A experimental pursuit and force recovery.
* BB-FI-04A experimental strict QB progression.
* BB-FI-06A Rip/Liz hook exchanges.

BB-FI-05A implementation was unconfirmed at research inspection.

Verify actual HEAD before proceeding. Preserve any subsequent development.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant football intelligence specifications.

2. Objective

Establish a foundation for customizable football coaching systems.

Blitz Board must eventually allow different coaches to install their own:

* Terminology.
* Assignments.
* Coverage responsibilities.
* Formation adjustments.
* Run-fit philosophies.
* Blocking rules.
* Protection rules.
* Conditional decisions.
* Communication rules.
* Assignment priorities.
* Exceptions and overrides.

Do not assume one football philosophy is universally correct.

Preserve existing stock coaching systems and current default behavior.

The first implementation must reuse existing working mechanics.

3. Permanent football intelligence requirements

BB-CFG-001 — Separate terminology from mechanics

Distinguish:

* Stable internal call ID.
* Tactical player ID.
* Coach terminology.
* Coaching profile ID.
* Profile revision.
* Schema version.
* Actual selected football policy.
* Current individual assignment.

Renaming a call must not change its football behavior, random keys or simulation results.

Different staffs may use identical terminology for different schemes.

Different coaching labels may refer to identical mechanics.

Do not change stable player or call IDs merely to support staff terminology.

BB-CFG-002 — Reuse existing football policies

For this initial pilot, support the existing runEdge policies:

* box
* spill
* scrape

Box generally maintains outside leverage and attempts to redirect the runner inward.

Spill redirects the run outward toward complementary force and alley defenders.

Scrape exchange changes selected dive and quarterback responsibilities against applicable option concepts.

Do not equate run-defense Box with Bunch Box coverage or other coaching terminology.

Do not treat Scrape as a universal replacement for every perimeter responsibility.

Preserve the existing scheme-specific implementation.

A named profile is not a complete custom football system.

BB-CFG-003 — Explicit profile installation

A coaching profile must not silently alter a play.

Use an explicit installation workflow:

1. Select an existing or newly created profile.
2. Resolve its supported settings.
3. Preview the current and proposed settings.
4. Identify conflicts.
5. Display preserved individual overrides.
6. Obtain explicit application or replacement.
7. Materialize the supported settings into the actual play setup.
8. Preserve appropriate profile revision and provenance.

Cancelling the operation must leave the existing setup unchanged.

If an existing runEdge setting conflicts with the selected profile, do not silently overwrite it.

Allow conscious replacement through the preview or retain the existing setting.

If the application cannot distinguish an inherited value from an explicit choice, treat the existing resolved value as explicit and require replacement confirmation.

Profile installation must not overwrite:

* Explicit run-role assignments.
* Explicit gap responsibilities.
* Fixed alignments.
* Rush gap overrides.
* Coach-drawn paths.
* Man-coverage assignments.
* Existing defensive package.
* Unrelated offensive settings.

Warn where these settings limit the profile’s intended effect.

If a coach manually changes the installed edge policy later, identify the profile as modified or detached.

Do not silently restore the earlier profile setting.

BB-CFG-004 — Versioned and immutable profiles

Use structured, bounded, validated profile data.

The profile contract should support:

* Stable profile ID.
* Immutable revision identifier.
* Schema version.
* Display name.
* Optional plain-text teaching note.
* Supported side.
* Supported scope.
* Selected existing policy.

For this pilot:

Side = defense.

Scope = runEdge.

Policy = one of the existing supported runEdge values.

Changing a profile must create a new revision or otherwise preserve the immutable previous revision.

Editing or deleting a current profile must not change previously saved plays or historical film.

Preserve the resolved profile settings in the saved setup or replay metadata where supported.

Do not depend on a mutable current profile library when playing historical film.

Reject unknown versions, unsupported values and invalid references clearly.

Do not silently substitute a different football policy.

Use appropriate payload limits and own-property validation.

Treat imported profile data as inert data.

Prohibit:

* Arbitrary JavaScript.
* Executable expressions.
* eval or equivalent execution.
* Unrestricted user functions.
* Unsafe object merging.
* Prototype-sensitive input attacks.
* Script or HTML injection.
* Unnecessary remote dependencies.

Escape display text.

Preserve legacy profile-free records.

BB-CFG-005 — Assignment precedence

For this initial pilot, preserve the following conceptual priority:

1. Legal and physical engine constraints.
2. Historical replay version and resolved setup.
3. Existing explicit player assignments and existing subsystem precedence.
4. Explicitly installed runEdge setting.
5. Existing defaults when no setting is supplied.

Do not introduce a second runtime assignment engine.

Resolve profile conflicts before simulation.

Preserve existing explicit player-level overrides.

A coach may deliberately install a scheme with a vulnerability.

Distinguish:

* Invalid configuration.
* Contradictory responsibility.
* Potential scheme vulnerability.
* Physical execution failure.
* Intentional coaching choice.
* Unknown information.

Do not automatically repair uncovered gaps or receivers.

BB-CFG-006 — Equivalent setup behavior

The profile installation system must use existing simulation mechanics.

A profile-installed Spill setup must behave identically to the equivalent manually configured Spill setup when all meaningful inputs are identical.

Compare:

* Seed.
* Mechanic versions.
* Initial alignment.
* Assignments.
* Movement frames.
* Meaningful events.
* Contact.
* Final result.

Optional display labels and profile provenance may differ.

Gameplay must not differ solely because a profile was used.

Do not introduce new random rolls, physical movement or reaction delays during installation.

Profile display names, profile-library order and unrelated stored profiles must not affect gameplay.

BB-CFG-007 — Future conditional rule authoring

Design the architecture so future coaching rules can eventually include:

* Stable rule ID.
* Rule revision.
* Supported position or role.
* Formation and situation scope.
* Permitted observations.
* Observation availability.
* Conditions.
* Priority.
* Allowed actions.
* Assignment ownership.
* Transfer requirements.
* Unknown-information behavior.
* Reassessment.
* Release conditions.
* Conflict handling.
* Explicit fallback.

Future rules must respect BB-FI-03A causal perception, BB-FI-04A decision timing and BB-FI-06A assignment exchanges.

Do not allow rules to access hidden opponent calls, future route samplers or unrestricted private world state.

Do not allow arbitrary executable scripts, recursion or unbounded loops.

Do not directly mutate player position or velocity from coach-authored rules.

A future declarative rule should select only supported, tested football actions.

Do not implement a universal conditional rule interpreter in this task.

BB-CFG-008 — Coach diagnostics

Where appropriate, explain:

* Installed coaching profile.
* Actual effective policy.
* Profile revision.
* Preserved assignments.
* Preserved individual overrides.
* Unsupported conditions.
* Assignment conflicts.
* Potential vulnerabilities.
* Actual executed behavior.

Do not claim a coaching policy is correct solely because it produces favorable yardage.

Distinguish simulated results from empirical game predictions.

4. Existing source findings

Inspect dist/defense-book.js.

Existing MATCH_RULES include:

* call
* off
* vertical
* seam
* lock
* firstOut
* firstIn

Existing zone techniques are also configurable.

Do not replace these controls.

Inspect dist/coverage.js:

* bookJob
* coveragePlan
* Explicit match-rule precedence.

Preserve existing coverage behavior and historical versions.

Inspect dist/run-fits.js:

* RUN_EDGES
* RUN_FRONTS
* RUN_ROLES
* runFrontFitsPackage
* runFitSettings
* runFitPlan
* runBlockLeverage
* Force, spill, alley and cutback mechanics.
* Existing option exchanges.

The existing runFitPlan establishes explicit run-role assignments before inferred jobs.

Preserve this behavior.

The existing runFitSettings has a default Box fallback.

Do not use that fallback to silently accept an invalid newly imported coaching profile.

Inspect dist/call-library.js:

* readCallLibrary
* callName
* bookMatchup
* restoreSavedDefense

The current bookMatchup implementation copies selected side-specific fields.

Any new profile provenance must be deliberately carried or cleared when installing saved calls.

Installing a saved offense must not accidentally erase or change the existing defensive profile.

Installing a different defense must not retain stale provenance.

Inspect dist/practice.js:

* validPracticePlay
* validSide
* readReplay
* Import and serialization paths.

Inspect saved plays, replay pins, drive records, workspace backups, staff exports and worker inputs.

Preserve the current offline architecture.

Inspect the existing Scheme Lab and Analyze Play roadmap.

Do not implement those complete workflows during this pilot.

5. Initial implementation scope

Implement one bounded optional feature:

Reusable, versioned defensive run-edge profiles using existing Box, Spill and Scrape controls.

Suggested synthetic profiles:

* Fence — Box.
* Bounce — Spill.
* Switch — Scrape exchange.

These are fictional staff names.

Each profile should optionally include a short teaching note.

Reuse existing run-fit mechanics and controls.

Prefer a small reusable validator and installation resolver.

Provide explicit preview and application behavior where practical.

Do not implement:

* A universal football rule interpreter.
* New pattern-match mechanics.
* New defensive fronts.
* New offensive plays.
* Full team roster management.
* Cloud profile storage.
* Shared school accounts.
* Complete Scheme Lab.
* Comprehensive conditional rule editing.
* Automatic football optimization.

If equivalent reusable profile functionality already exists, preserve it and add characterization tests rather than duplicating it.

If safe UI or persistence integration requires significant architecture changes, stop at a fixture-controlled proof and documented migration plan.

Clearly disclose the resulting limitations.

Do not manufacture unnecessary code changes.

6. Historical replay compatibility

Historical plays must retain their actual resolved settings.

A later profile edit must not change previously pinned film.

A metadata-only profile installation should not require a new physics or coverage version if equivalent resolved setups produce identical gameplay.

Use an appropriate profile schema version.

If the proposed implementation changes actual football behavior for identical resolved inputs, investigate that regression.

Do not hide it behind an unrelated version bump.

Any intentional new mechanic requires a separately authorized, versioned implementation.

Preserve:

* Coverage v17 and v18 behavior.
* Default run-fit v11.
* Experimental run-fit v12.
* Blocking v8.
* Default hybrid QB v6.
* Experimental strict QB v7.
* All applicable earlier replay versions.

7. Owner visual verification

Provide a small set of comparable pinned practice examples.

Compare:

A. Counter or Power against a Box profile.

B. The same play against a Spill profile.

C. Zone Read against the existing Box policy.

D. The same option concept against Scrape.

E. A profile installation with an explicit player-level force or gap override.

F. A saved replay that remains unchanged after its original profile is revised.

Use identical seeds and comparable situations.

Use both high-school hashes where appropriate.

Show:

* Selected profile.
* Effective run-edge policy.
* Actual defender responsibilities.
* Relevant blocking interaction.
* Force and spill behavior.
* Option dive and quarterback responsibilities.
* Preserved overrides.
* Actual outcome.

Do not require a particular offensive gain to demonstrate success.

Explain how I can inspect these examples in existing Film, Practice or Run review tools.

8. Proposed automated acceptance tests

The following 36 scenarios constitute the proposed acceptance and characterization matrix.

Use explicit initial conditions, stable seeds, applicable mechanic versions and known assignments.

Use seed zero and at least one nonzero seed where appropriate.

1. Existing profile-free play: preserve historical behavior.
2. Box profile versus equivalent manual Box setup: identical gameplay.
3. Spill profile versus equivalent manual Spill setup: identical gameplay.
4. Scrape profile versus equivalent manual Scrape setup: identical applicable option behavior.
5. Preview Box-to-Spill change: show exact differences without mutation.
6. Cancel installation: preserve editor and saved pins.
7. Conflicting existing setting without replacement consent: preserve existing choice.
8. Explicit replacement: change only supported settings and provenance.
9. Explicit force or gap override: preserve responsibility.
10. Fixed alignment, drawn path and rush override: preserve existing behavior.
11. Man assignment and green dog: no unauthorized reassignment.
12. Spill against kick-out: preserve separate force and alley responsibilities.
13. Box against kick-out: preserve existing outside leverage behavior.
14. Scrape against give and keep: preserve dive and quarterback responsibilities.
15. Intentional uncovered gap: do not silently repair.
16. Manual edge-policy change after installation: identify modified or detached profile.
17. Rename profile only: identical mechanics and seeds.
18. Two profiles with the same display name: distinguish by stable identity.
19. Edit profile after play is saved: preserve older revision and setup.
20. Edit or delete profile after replay is pinned: preserve historical film.
21. Install saved defense into different offense: preserve correct side-specific profile metadata.
22. Install saved offense into existing defense: preserve installed defensive settings.
23. Replace defense with profile-free call: remove stale provenance.
24. Practice import and export: preserve supported profile snapshot and revision.
25. Drive, backup and staff export: preserve compatibility and safe display text.
26. Invalid policy, schema or version: clear rejection before mutation.
27. Oversized input and prototype-sensitive fields: bounded, safe validation.
28. Markup or script-like text in profile alias: inert display or rejection.
29. Conflicting resolved setup and profile snapshot: reject or explicitly identify valid detached state.
30. Reorder profile records and repeat independent simulations: identical gameplay.
31. Mirrored high-school hashes: appropriate equivalent behavior.
32. Full-film, headless and worker simulation: consistent gameplay and results.
33. Diagnostics enabled versus disabled: identical gameplay.
34. Archived replay versions: preserve historical results and experimental opt-in behavior.
35. Positive control: Box-to-Spill installation must change the applicable existing football policy, not merely rename it.
36. Representative performance and storage tests: bounded memory and processing overhead.

For each implemented test, record:

* Initial setup.
* Profile and revision.
* Effective settings.
* Preserved assignments.
* Expected behavior.
* Prohibited behavior.
* Actual behavior.
* Pass or fail.

Explicitly identify deferred tests.

Do not claim all 36 scenarios passed unless actually executed.

9. Regression and performance

Run applicable focused tests, npm run verify and npm run bench.

Preserve:

* Existing football assignments.
* Match coverage.
* Run fits.
* Blocking and protection.
* RPO mechanics.
* QB decisions.
* Existing athlete-profile work, if implemented.
* Stable player and call IDs.
* Coach overrides.
* Historical film.
* Saved plays.
* Practice scripts.
* Staff exports.
* Workspace backups.
* Offline operation.
* Worker simulations.
* Seeded reproducibility.

Do not perform per-tick mutable profile-library lookups.

Resolve profile settings before simulation.

Compare performance under comparable conditions.

Investigate median processing-time increases above 10% as a proposed engineering threshold, not a validated physical iPad requirement.

Report simulated tick counts alongside processing times.

Keep current physical iPad, offline and printing release gates outstanding.

10. Research references

USA Football — Dante Bartee, split-field Cover 7, MOD and MEG:

https://blogs.usafootball.com/blog/7382/college-coach-details-quarters-coverage

USA Football — Cover 7 adjustments and run fits:

https://blogs.usafootball.com/blog/7422

Will Wagner — Coverage Adjustments vs. 3-Receiver Sets:

https://americanfootballquarterly.com/article/5317-coverage-adjustments-vs-3receiver-sets/

Kyle Langhoff — Fixed Front and field/boundary adjustments:

https://americanfootballquarterly.com/article/6282-fixed-front-defending-trips-to-the-field-and-t/

AFCA — Barry Tripp defensive philosophy and run-fit terminology:

https://www.afca.com/2025-convention-recap-barry-tripp-johnson-smith-defensive-philosophy/

Glazier Clinics — Jason Thier, inside-out defense, spill and force:

https://www.glazierclinics.com/football-coach-resources/defend-inside-out-with-i-scrape-i-spill-run-fits

JSON Schema documentation:

https://json-schema.org/docs

The football sources demonstrate legitimate differences between coaching systems.

They do not establish one universal football philosophy.

The engineering reference supports structured data validation. It does not mandate adding a new dependency.

11. Completion requirements

Save this specification under:

docs/football-intelligence/handoffs/BB-FI-26A-CODEX.md

Save actual implementation findings under:

docs/football-intelligence/BB-FI-26A.md

Update the intelligence progress record and engineering documentation without overwriting newer evidence.

Report to me:

1. Existing customization capabilities.
2. Confirmed limitations.
3. Features implemented.
4. Supported and unsupported profile settings.
5. Assignment and override precedence.
6. Profile revision and replay protection.
7. Tests executed, passed, failed and deferred.
8. Performance measurements.
9. Owner visual verification instructions.
10. Remaining football and engineering limitations.
11. Current branch and commit.
12. Recommended next engineering task.

Distinguish software verification from independent coaching validation.

Do not claim independent validation unless it occurred.

Do not merge, deploy or begin another intelligence chapter without my authorization.

Complete this as one bounded, carefully tested improvement to Blitz Board.
