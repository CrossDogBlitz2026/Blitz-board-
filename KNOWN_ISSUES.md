# Known issues and next engineering tasks

Priorities refer to order of development. The first release is an owner-private coaching app. The launch items become blockers when expanding to a shared or paid service.

| Priority | Finding | Evidence and next test |
| --- | --- | --- |
| P0 | Assignment accuracy needs independent film review, especially against two live inside verticals, late route changes and bunch traffic. | The existing safety fixtures cover important cases and the route classifier uses threshold branches. Build a mirrored Trips/Bunch set with a second coach checking each key, overlap and exchange. Assert safety leverage and teammate readiness. |
| P0 | The intended run/pass type is known by the simulation before the snap. | The loop branches from the stock call’s type. Zone read can give or keep. Build one true RPO with shared mesh, constraint defender and observable give/throw decision. Test both decisions, legal timing assumptions and old replay stability. |
| P0 | A source checkout and current Playbook backup have different coverage of work in progress. | Playbook backup covers saved calls, practice and plans. Draft, active drive, preferences and undo are separate. Add versioned full-workspace export/import with validation, conflict handling and a recoverable write boundary. |
| P0 | Team identity, authorization and cloud data lifecycle require implementation before shared access. | Current app is browser-local with host-level private access. Add team isolation, revisioned records and restore drills before storing school material on a server. |
| P1 | Contact and recovery use heuristics. Unusual overload and delayed games can still leave late gaps in help. | Protection and run line use separate geometry and thresholds. Add slide and twist fixtures as the coordinator extracts stable protection states. Test uncovered help, handoff timing and handling multiple threats per gap. |
| P1 | Run and pass decisions share approximated reactions and speed. | Generic path sampling, fixed pursuit windows and default speed archetypes simplify full-speed contact. Separate recognition, first step, acceleration and pursuit. Validate with a coach film set and test stop, cut and recovery behavior. |
| P1 | Defensive terminology and athlete traits are mostly stock. | Position substitutions, speed archetypes and user paths exist. Add team aliases and explicit athlete profiles keyed separately from assignment slots. Test saving/restoring profiles and reproducible film a year later. |
| P1 | College field dimensions, broader high school rule modes, penalties and special teams are missing. | The editor is 11-on-11 with HS/NFL hash profiles and simplified formation legality/scoring. Add rules as distinct profiles with verified geometry, eligibility and state transitions. |
| P1 | Warm browser QA does not establish iPad touch latency or accessibility. | No physical device or public accessibility conformance audit used for this handoff. Measure pointer capture, thumb targets and layout on iPad Safari. Provide focusable keyboard equivalents and labeled assignment summaries. |
| P1 | Several read paths accept minimum-shaped saved data, and browser quota is shared across records. | Import validation is strongest for practice/backup. A damaged draft or dangling Game Plan reference can still limit use. Validate a common canonical schema, cap import sizes and test corruption, duplicates, quota and rollback. |
| P2 | The board controller owns renderer, UI orchestration, storage and game controls. | Module extraction will pay off where fixtures allow parity tests. Split by play actions, transport, canvas rendering and storage while keeping IDs and features stable. |
| P2 | Staff export is a downloadable copy. | A file can be opened outside the app and cannot be centrally revoked. Teach users what is included. Use team-controlled, time-scoped sharing when accounts exist. |
| P2 | No operating or distribution integration exists yet for subscribing schools. | Billing, school procurement, access revocation, team collaboration, audited backups and support procedures are future milestones. Use cost and pilot assumptions in the commercial plan. |

## Previously reported problems with regression coverage

| Reported problem | Permanent regression file |
| --- | --- |
| Safety leaves a middle streak for an outside route | tests/coverage.test.mjs |
| DE starts a rush before taking RB, including 3–4 stand-up edges | tests/back-coverage.test.mjs |
| Two blockers lose their double, climb early or help the wrong gap | tests/offensive-line.test.mjs |
| Defenders abandon fit or stop following a runner | tests/run-fits.test.mjs and tests/assignment-discipline.test.mjs |
| Coverage reacts to the wrong route combination | tests/coverage.test.mjs and tests/assignment-discipline.test.mjs |
| Set motion or formation strength fails to shift responsibilities | tests/run-fits.test.mjs and tests/formation-installs.test.mjs |
| QB throws short on fourth-and-long despite a conversion window | tests/staff-install.test.mjs |
| A long gain ends at the initial drawing edge | tests/staff-install.test.mjs |
| Older saved film changes on reopen | tests/replay-compatibility.test.mjs and tests/assignment-discipline.test.mjs |

These tests establish specific behavior on reproducible cases. Broader coaching validation remains a milestone.
