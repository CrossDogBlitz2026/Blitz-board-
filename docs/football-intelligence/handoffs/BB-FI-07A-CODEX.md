BLITZ BOARD FOOTBALL INTELLIGENCE

BB-FI-07A v1.0.0 — Offensive Formations, Spacing and Structural Intelligence

This specification was developed by my separate football intelligence research department.

Your responsibility is engineering, implementation, testing and documentation.

Preserve all existing working functionality. Do not rebuild Blitz Board or unnecessarily repeat completed football research.

1. Engineering baseline

Repository: CrossDogBlitz2026/Blitz-board-

Development branch: codex/practice-period-packs

Latest inspected repository progress:

* Application version: 0.27.0
* Default coverage version: 18
* Experimental athlete-profile coverage version: 19
* Default run-fit version: 11
* Experimental pursuit run-fit version: 12
* Blocking version: 8
* Default hybrid QB play version: 6
* Experimental strict QB play version: 7
* Repository-reported passing tests: 526
* Static asset checks: 71
* Standard formation matchups: 9,672
* Neutral athlete-profile comparisons: 496

Confirmed repository documentation:

* BB-FI-03A ordinary man-coverage perception.
* BB-FI-02A experimental pursuit.
* BB-FI-04A experimental strict quarterback progression.
* BB-FI-06A Rip/Liz hook exchanges.
* BB-FI-05A experimental individual athlete profiles.

Implementation of BB-FI-01A, BB-FI-01B and BB-FI-26A remains unconfirmed by the research department.

Verify actual HEAD before proceeding. Preserve subsequent development.

Read AGENTS.md, FOOTBALL_ENGINE.md, ROADMAP.md, docs/ARCHITECTURE.md and relevant previous intelligence specifications.

2. Objective

Improve Blitz Board’s understanding and explanation of offensive formation structure.

The engine must distinguish:

* Offensive personnel.
* Physical player identity.
* Tactical position.
* Formation.
* Receiver distribution.
* Receiver numbering.
* Receiver spacing.
* Attached blocking surfaces.
* Backfield alignment.
* Passing strength.
* Run strength.
* Field and boundary.
* Protection orientation.
* Coach-declared strength.
* Actual defensive adjustments.

The initial implementation must be a small read-only formation inspection feature.

Do not replace the existing formation, coverage, blocking or run-fit systems.

3. Permanent football intelligence requirements

BB-STR-001 — Personnel versus formation

Personnel describes the types of players on the field.

Formation describes where those players align.

Assignment describes their responsibilities.

These are separate concepts.

Examples:

* 10 personnel: one running back, zero tight ends, four wide receivers.
* 11 personnel: one running back, one tight end, three wide receivers.
* 12 personnel: one running back, two tight ends, two wide receivers.
* 21 personnel: two backs, one tight end, two wide receivers.
* 00 personnel: five wide receivers.

All conventional examples include a quarterback and five offensive linemen.

An offense using 11 personnel can move its running back outside and create Empty without changing personnel.

Do not automatically convert Empty to 00 personnel.

Do not infer physical athlete identity from tactical slot names.

Preserve stable X, H, Y, Z, RB and other tactical IDs.

The RB slot may represent a fifth wide receiver in existing Empty formations.

BB-STR-002 — Formation strength

Keep these independent:

1. Passing strength.
2. Run surface strength.
3. Field and boundary.
4. Backfield alignment.
5. Protection load and orientation.
6. Coach-declared strength.

These can point in different directions.

Do not use one universal strong-side variable to replace every existing planner.

Passing strength should identify its counting convention.

Run strength should identify its surface or installed coaching convention.

Field and boundary should derive from physical ball location and available space.

Protection direction must preserve the selected protection scheme and declared point.

For nominal high-school geometry:

* Field width: 53 1/3 yards.
* Ball on left hash: approximately 17.78 yards to the left sideline and 35.56 yards to the right.
* Ball on right hash: reverse those distances.
* Middle: balanced available space.

Distinguish nominal field geometry from existing approximate engine dimensions.

Do not silently change coordinate or hash behavior.

Equal receiving counts must remain identifiable as a raw tie even when the installed policy resolves the tie toward the field or a specific side.

BB-STR-003 — Receiver distribution and numbering

Support inspection of:

* 2x2.
* 3x1.
* 3x2.
* 4x1 where represented.
* Bunch.
* Stack.
