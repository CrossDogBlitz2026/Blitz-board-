# Known issues and next engineering tasks

Priorities refer to order of development. The first release is an owner-private coaching app. The launch items become blockers when expanding to a shared or paid service.

| Priority | Finding | Evidence and next test |
| --- | --- | --- |
| P0 | Assignment accuracy needs independent film review, especially against two live inside verticals, late route changes and bunch traffic. | The existing safety fixtures cover important cases and the route classifier uses threshold branches. Build a mirrored Trips/Bunch set with a second coach checking each key, overlap and exchange. Assert safety leverage and teammate readiness. |
| P1 | Defensive backs distinguish Inside Zone from Bubble RPO before visible cues. | [Matched reps](docs/football-intelligence/BB-FI-03A.md#bubble-first-step) split at tick 1. [Offline FS read](docs/football-intelligence/BB-FI-03A.md#delayed-fake-and-two-seams) holds through a synthetic fake with H and Y vertical. [Support timing](docs/football-intelligence/BB-FI-03A.md#support-reach) costs 28–29 ticks. The right-hash extension misses the runner even with earlier recognition. [Right corner](docs/football-intelligence/BB-FI-03A.md#outside-support) reaches range at 8 yd/s but misses at 9 on the right in unobstructed pursuit. The [offline blended angle](docs/football-intelligence/BB-FI-03A.md#corner-angle) closes the straight gap only from the recorded starting state. [Tracking Z first](docs/football-intelligence/BB-FI-03A.md#corner-release) misses both straight and cut paths at 8 and 9 yd/s. [Patient inside technique](docs/football-intelligence/BB-FI-03A.md#patient-inside-technique) reduces separation on runs but leaves more room on a stop. [Revised close](docs/football-intelligence/BB-FI-03A.md#closing-on-visible-breaks) has a short-lived right-hash regression on the boundary out. [Confirmed boundary stop](docs/football-intelligence/BB-FI-03A.md#boundary-stop-and-restart) leaves the early gap and risks late vertical leverage. |
| P1 | Rip/Liz treats both hooks as sharing the same view of releases and the installed distribution. Traffic or a missed call can change real leverage. | Have a coordinator grade the [six reps](docs/football-intelligence/BB-FI-06A.md), particularly the last two, before calibrating carry distance or adding communication errors. |
| P1 | [Mesh choice v9](docs/football-intelligence/BB-FI-09A.md) assumes clear sight of the crossing partner and a delivered field view. Timing and braking are synthetic. A late collision after commitment is unmodeled. | Review pins B–E with a coordinator. Keep stock Mesh fixed and leave the physical release gates open. |
| P1 | Strict v7 uses live engagement. [Optional v8](docs/football-intelligence/BB-FI-08A.md) delays geometry and keeps every defender in the estimate, which can overstate pressure from a blocked rusher. Hybrid scoring still uses assignment information. | The [v7 fixture](docs/football-intelligence/BB-FI-04A.md) limits receiver evaluation and removes those assignment inputs from strict estimates. Validate the pressure radius, eligible hot answers and actual throwing windows with coaches. Physical Safari and Files checks remain open. |
| P1 | Most stock calls declare run or pass before the snap. | Inside Zone Bubble, Zone Read Bubble and Inside Zone Glance use live mesh reads. Coaches still need to grade the linebacker fit, release timing and downfield blocking limits. [Glance review](README.md#review-inside-zone-glance) |
| P0 | Team identity, authorization and cloud data lifecycle require implementation before shared access. | Current app is browser-local with host-level private access. Add team isolation, revisioned records and restore drills before storing school material on a server. |
| P1 | Contact and recovery use heuristics. Unusual overload and delayed games can still leave late gaps in help. | Protection and run line use separate geometry and thresholds. Add slide and twist fixtures as the coordinator extracts stable protection states. Test uncovered help, handoff timing and handling multiple threats per gap. |
| P1 | Default v11 can reverse a widening nickel in one frame and overestimate reach across the direction of travel. | [Experimental v12](docs/football-intelligence/BB-FI-02A.md) addresses these cases on pinned reps. Check wider paths, missed tackles, performance on an iPad and coach grades before considering any default change. |
| P1 | Run and pass decisions share approximated reactions and speed. | Force recovery and pursuit use the current velocity and a modeled acceleration limit. Generic path sampling and default speed archetypes still approximate contact and recovery. Have coaches grade first steps and outside leverage in actual film. |
| P1 | Defensive terminology and athlete traits are mostly stock. | The [v19 pilot](docs/football-intelligence/BB-FI-05A.md) binds anonymous athletes independently of slots in pinned man coverage. Independent grades, measured parameters, long-term portability, substitutions and workload accounting remain open. |
| P1 | College field dimensions, broader high school rule modes, penalties and special teams are missing. | The editor is 11-on-11 with HS/NFL hash profiles and simplified formation legality/scoring. Add rules as distinct profiles with verified geometry, eligibility and state transitions. |
| P1 | Warm browser QA does not establish iPad touch latency or accessibility. | No physical device or public accessibility conformance audit used for this handoff. Measure pointer capture, thumb targets and layout on iPad Safari. Provide focusable keyboard equivalents and labeled assignment summaries. |
| P1 | Several read paths accept minimum-shaped saved data, and browser quota is shared across records. | Import validation is strongest for practice/backup. Game Plan can repair a missing offense. Validate damaged drafts and other record types with a common schema and test corruption, duplicates, quota and rollback. |
| P2 | The board controller owns renderer, UI orchestration, storage and game controls. | Module extraction will pay off where fixtures allow parity tests. Split by play actions, transport, canvas rendering and storage while keeping IDs and features stable. |
| P2 | Board undo and redo history live in the current tab. | Workspace backups carry the board, drive and drawing grid. Persisting older edit states would need its own history and storage limits. |
| P2 | Staff export is a downloadable copy. | A file can be opened outside the app and cannot be centrally revoked. Teach users what is included. Use team-controlled, time-scoped sharing when accounts exist. |
| P2 | No operating or distribution integration exists yet for subscribing schools. | Billing, school procurement, access revocation, team collaboration, audited backups and support procedures are future milestones. Use cost and pilot assumptions in the commercial plan. |

## Previously reported problems with regression coverage

| Reported problem | Permanent regression file |
| --- | --- |
| Hook or receiver order could change Rip/Liz ownership, a disabled match check could receive a transfer and repeat exchanges were missing in Film. | [Rip/Liz hook exchange](tests/rip-hook-exchange.test.mjs) |
| Ordinary man leverage skipped the observation delay when Y stayed in protection. Other player knowledge risks remain under review in the [dependency audit](docs/football-intelligence/BB-FI-03A.md). | [Coverage v17](tests/man-observation.test.mjs) |
| A tight corner could hide the selected Film link and the receiver label at the mesh. | [Close coverage labels](tests/board-coverage.test.mjs) and [both Glance hashes](tests/rpo-glance.test.mjs) |
| An outward step into the backside B gap could look like a drop on Glance. A guard could climb beyond two yards before release. | [Glance reads, blocking depth and coverage help](tests/rpo-glance.test.mjs) |
| Safety leaves a middle streak for an outside route | tests/coverage.test.mjs |
| Palms loses the safety's help on a late wheel while the trap corner is still closing | tests/palms-wheel.test.mjs |
| Trips Special leaves the nickel underneath a late wheel without help over the top | tests/special-wheel.test.mjs |
| Rip/Liz releases help on the No. 3 wheel when the seam defender is only briefly ahead | tests/rip-wheel.test.mjs |
| DE starts a rush before taking RB, including 3–4 stand-up edges | tests/back-coverage.test.mjs |
| An end or outside linebacker follows an inherited rush path while film says he has the tight end in man | tests/edge-tight-end.test.mjs |
| A stand-up outside linebacker leaves his RB check-release assignment one frame after a deep pickup | tests/green-dog-check.test.mjs |
| Two blockers lose their double, climb early or help the wrong gap | tests/offensive-line.test.mjs and tests/duo-blocking.test.mjs |
| Counter back speeds up while a puller is tied up short of the turn | tests/counter-timing.test.mjs |
| Corner is too wide or blocked when Counter spills to his side | tests/counter-spill.test.mjs |
| Scraper runs into a guard before clearing the front or the Pistol keep follows the back's cut | tests/scrape-exchange.test.mjs |
| An automatic jet bump pulls a box linebacker out of his run fit | tests/jet-run-fits.test.mjs |
| Lead timing counts a block short of its turn or run blockers miss a defender who leaves his blitz delay | tests/delayed-run-fits.test.mjs |
| The guard passes off a stunt before the free tackle reaches contact | tests/stunt-pickup.test.mjs |
| A checking back releases before a visible late rusher reaches the protection lane | tests/check-release.test.mjs |
| The weak safety lines up on the strong side of an Under front against two attached tight ends | tests/two-te-run-fits.test.mjs |
| A backside defender leaves the cutback while the runner is wide behind the line and reaches full pursuit speed in his first step | tests/run-pursuit.test.mjs |
| A force defender chases from inside on the block shed when he can still recover outside leverage | tests/force-recovery.test.mjs |
| An available alley defender stays inside when a pitch or wide zone beats the blocked force defender | tests/perimeter-force.test.mjs |
| Defenders abandon fit or stop following a runner | tests/run-fits.test.mjs and tests/assignment-discipline.test.mjs |
| Coverage reacts to the wrong route combination | tests/coverage.test.mjs and tests/assignment-discipline.test.mjs |
| Set motion or formation strength fails to shift responsibilities | tests/run-fits.test.mjs and tests/formation-installs.test.mjs |
| QB throws short on fourth-and-long despite a conversion window | tests/staff-install.test.mjs |
| A long gain ends at the initial drawing edge | tests/staff-install.test.mjs |
| Older saved film changes on reopen | tests/replay-compatibility.test.mjs and tests/assignment-discipline.test.mjs |

These tests establish specific behavior on reproducible cases. Broader coaching validation remains a milestone.
