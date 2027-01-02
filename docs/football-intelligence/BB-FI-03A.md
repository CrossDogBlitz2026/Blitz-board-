# BB-FI-03A · Causal man coverage

[Engineering handoff](handoffs/BB-FI-03A-CODEX.md) · [Six pinned reps](../examples/man-observation-review.json) · [Pilot tests](../../tests/man-observation.test.mjs)

Inspected 2026-12-12 on clean `codex/practice-period-packs` at `20b149c6b04e50e7a3d39eb5efb87e5d1d11b17c`. Package 0.27.0. Baseline coverage 16, run fit 11, blocking 8, play 6. Retained baseline log recorded 459 tests and 9,672 formation checks.

## Decision and boundary

Mike in Cover 1 used his man's live position whenever the engine marked the man as a blocker. On the same movement track, changing only that private flag changed his leverage target on the very first moving sample. In actual Four Verticals film his position diverged by tick 2 across the two protection calls. This is a reproducible current-path leak with a local correction.

Run versus play action crosses setup, interaction, movement and flow selection. Changing just the linebacker goal would still let hidden call metadata select his subsystem. The selected receiver pilot addresses ordinary man leverage when the pass or RPO tracker owns the read. It leaves the larger run/pass boundary for a separately authorized migration.

## Dependency audit

All source paths are under `dist/`. Test names refer to `tests/*.test.mjs`. “Source” means the branch and dependency are present in code. It does not establish a paired behavioral failure. Severity estimates the risk of an incorrect decision for the stated task.

| Source and function | Input and classification | Reachability, evidence and severity | Correction or control and related tests |
| --- | --- | --- | --- |
| man-coverage.js · startManReads, observeManReleases, manLeverage | Own man key and center alignment are permitted. Positions are observable. A private isBlocking flag bypassed delivery. | Current at baseline, reproduced directly and in both-hash film. High. | Fixed for v17. Keep a delayed position ring through blocking. man-observation, assignment-discipline, edge-tight-end. |
| simulation.js · simulate, defensiveGoal | The call type executes the world legitimately. It also selects runFits, manReads, coverage reads, flow and defender goals. preset.fake steers eligible zone LBs from .16 to .56 s directly. | Current source, high. Matching run/fake cues have yet to be isolated. | Capture guard and backfield keys on both calls before selecting a response. Preserve ordered blitz paths. assignment-discipline, delayed-run-fits. |
| simulation.js · simulate, defensiveGoal | The .34 s look ahead samples the actual future opponent route. | Legacy only. Only legacyCoverage builds distribution and sets matchTarget. Low current risk. | Keep replay path isolated. replay-compatibility, trips-bunch-coverage. |
| simulation.js · defensiveGoal, readBackProtection | Blitz and green-dog calls belong to the defender. Rush pursuit can switch to the true carrier after exchange.end + .05. Green dogs initialize on passes and consult protection, check and chip state alongside real contact. | Current source, high for carrier identity, medium for dog timing. Specific false recognition unproven. | Deliver possession and sustained engagement evidence. Keep the .10 s check-release confirmation and independent blitz timing. green-dog-check, back-coverage, check-release. |
| coverage.js · declare, receiver, matchPlayCall | Observed releases and numbered keys are valid. Nonempty authored paths, isBlocking and routeHeldUntil can exclude threats. This is a path-presence check, not a geometric route-length measurement. | Current source, high. Paired zone effect unproven. legacyUnderneath also uses eligibility filters. | Replace eligibility shortcuts with observed release/contact states. Regression anchors include palms-wheel, special-wheel, trips-bunch-coverage. |
| coverage-reads.js · readThreats, capRead, readPoach, assignWalls and coverage.js · matchPlayCall | Short projections from observed velocity and actual leverage are inference. Blocking, chip, future hold expiry and path presence are private filters. Teammate matched, focus and availability can be read immediately. | Current source, medium–high. No modeled communication delay identified. | Preserve motion projection. Require evidence of commitment or installed communication for help. rip-crossing, rip-wheel, coverage. |
| run-fits.js · readRunFlow, readFitKeys, runCue | Guard steps and pulls are visible evidence. Counter flag selects spill support. Pitch and stretch combinations select perimeter help. Draw suppresses early keys. These offensive tags are hidden. | Current source, high. Paired causal tests deferred. | Infer pull, width, pitch and conflicting evidence from motion. counter-spill, perimeter-force, jet-run-fits. |
| run-fits.js · readFitGoal, scrapeExchangeGoal, pursuitGoal, backManPoint | Gap, scrape and force jobs are authorized. exchange.end and read.decided are world timing and decision state. Using these, draw, back.isBlocking or carrier identity to infer possession before delivery risks leakage. | Current source, high. runFitGoal also retains earlier version paths. | Share observable handoff/retention evidence with pursuit. Keep unknown possession possible. scrape-exchange, run-pursuit, two-te-run-fits, force-recovery. |
| rpo.js · fitsDuringMesh, observeRpo and simulation.js · simulate | The QB knows the tag and reads a live key. The defense can be selected by tag. A pull sets context.isRun false after this tick's defender intents, changing the next tick's flow and coverage gates. | Current source, high. An early physical response solely from this flag remains unproven. | Separate the QB's choice from delivery of observable ball movement. rpo, rpo-zone-read, rpo-glance. |
| quarterback.js · flightWindow, scoutWindows, windowCoverage | The QB can project his own landmarks and extrapolate defenders. Internal matching, blitz and coverage flags used in estimates can expose opponent intent. | Current source, medium. No future defensive trajectory sampler established. | Keep own-route planning. Compare identical observed defenders with different hidden jobs. qb-hot, qb-third-down. |
| quarterback.js · breaksOnPass and simulation.js · defensiveGoal, resolvePass | A reaction delay exists, then target identity and exact endpoint affect eligibility and movement. Placement, interpolation and catch resolution legitimately use the endpoint. | Current direct dependency, high. Identical early ball tracks with different endings require a controlled fixture. | Feed defenders delivered flight samples and uncertainty. Keep placement authoritative for physics. coverage, pressure, qb-hot. |

## Coverage 17 implementation

The existing tracker records target positions after route and snap contact updates, before blocker advancement and defender movement. It shares a fixed 13-position ring per marked target at 60 Hz. One extra slot retains the sample preceding the longest delayed read. Alignment is available at tick zero. Existing .19 s linebacker and .12 s other delays round to 11 and 7 ticks. These are modeling assumptions. The model assumes visibility of the marked player and formation center. Contact affects observed displacement. This rule needs neither ball identity nor a separate contact classification.

The observation adapter records stable assignments at the snap. Only old versions retain the direct blocking shortcut. The v17 inside-leverage rule consumes delivered X, Y and center X as numbers. It shades up to .35 yards inside and aims .65 yards deeper using the existing formula. A missing or nonfinite delivered point yields unknown and a hold at the defender's current position. The next valid point restores tracking. No run/pass diagnosis or assignment exchange is inferred. Back keys, explicit steps, press, zone matches, pass breaks and live run jobs have their own precedence outside this rule.

For engineering review, pass an optional synchronous `onManRead(read)` to `simulate`. It reports the ID, assignment and key, public situation, rule, observed and available times, decision time, position, displacement in yards per tick, prior and current state, intent and reason. Coordinates are detached from the ring and movement result. The engine stores no extra diagnostic timeline and consumes no extra rolls. Actual movement still depends on speed, engagement and pursuit. The callback covers the active v17 ordinary man rule only. Standard Film and staff export use the existing recorded positions.

Coverage version 17 flows through the existing replay tuple, practice reader, drive, workspace validator and batch options. The other mechanic versions retain their baseline values. Staff HTML contains sampled film, so use the live board for exact frames. Current ordinary man tracking is a limited perception pilot. Field of view, occlusion, probabilistic recognition, a general uncertainty model and new simulation modes remain outside this slice.

## Test evidence and first divergence

Ticks are 1/60 s. The six-rep file uses seed 27, Gun Doubles Four Verticals, Cover 1, HS first-and-10 at own 30, Mike (base 7.65 yd/s) on Y (7.8). Change only max protection versus half-slide with RB scan for the current pair. Test comparisons use the ordered read stream, actual frame coordinates and named jobs.

| Cases in the handoff | First observation and decision | Pass criterion and prohibited shortcut |
| --- | --- | --- |
| 19, 25, 28, 31, 35 · flag isolation, ring and order | Identical tracks throughout 48 ticks. Old shortcut diverges on first moving sample. V17 has no divergence. | Changing only the blocking flag, only the path presence, or reversing Mike and corner iteration must preserve every read and goal. |
| 25, 31, 35 · two hash pairs | First Y film difference tick 1. At capture the blocker has yet to advance. First differing sample tick 2, delivered tick 13. First Mike intent and physical divergence tick 13, versus old physical tick 2. | Identical delivered read and responsibility through tick 12. Must react at 13. |
| 11, 12 · real route pairs on left hash | Slant/go first differing Y point tick 27, delivered intent change 38. Slant/double move first difference 49, decision 60. | Full read prefix equal. First decision difference exactly 11 ticks after the measured break. |
| 25, 32, 35 · controlled cut or invalid sample | Change at tick 20. Corner receives and reacts at 27, Mike at 31. Missing point recovers one tick later. | Each changes with the cut. Invalid data holds finite current position, with no fallback to a live opponent or future sampler. |
| 29, 30, 31, 36 · diagnostics and portability | Identical inputs, zero expected divergence. | Require identical traced frames despite mutation of callback copies, equal batch events, reads and results, practice and drive film parity, and identical packed clips. Both archived v16 max-protection digests must match pre-edit frames, events, result and duration. |

**Deferred causal comparisons.** Existing regression tests protect examples of behavior in these areas. They provide narrower evidence than the proposed matched-observation experiments.

- 1–6, 10, 23–24 require synchronized guard, back, draw, delayed screen, misdirection, possession and play-action cues across subsystems.
- 7–9 require defensive traces through matched RPO and option meshes. Existing give/keep, scrape and pass decisions have regression coverage.
- 13–16 and 26 require controlled zone eligibility, wheel, seam, sit and teammate delivery histories. Existing match and exchange tests ran.
- 17 and 27 have existing green-dog, edge TE, chip, drawn-step and run-role controls. The pilot's stay-in/release pair omits a chip. Full causal comparisons under those overrides remain open.
- 20 requires common observation delivery across distinct hidden play types. 21–22 require receiver-independent ball tracks. 33–34 require isolating future sampling from observed projections and testing QB estimates under changed defensive intent. Case 19 covers ordinary man only. Case 28 covers rule iteration, not the entire physics loop.

## Coach walkthrough

Import the linked JSON through Practice → Script settings and sharing → Import script. Choose Open on field, then Run play. Pause and step through the first .22 seconds. Compare reps 2 and 3 on the left hash, then 5 and 6 on the right. Watch M stay on the same initial angle before responding to Y. Compare the paths again around .50 s for a clearer visual difference. Reps 1 and 4 replay the earlier timing for the same stay-in call. The early difference is small. Use the trace assertions for exact timing.

## Verification record

Ten pilot tests passed. Final `npm run verify` passed 68 static assets, 469 tests and 9,672 formation checks. With Node 24.22.3 Linux x64, `npm run bench` measured these times in milliseconds, one run per revision.

| Case | Baseline median / p95 | Pilot median / p95 |
| --- | --- | --- |
| Mesh Rail vs Cover 1 Press | 5.78 / 17.43 | 3.90 / 6.78 |
| Wing Split Zone vs Sam Fire | 2.40 / 4.38 | 2.00 / 3.39 |
| I Wide Zone vs Under | 3.02 / 8.25 | 2.54 / 6.03 |
| 32 unrendered reps | 46.75 / 105.88 | 46.78 / 58.16 |

The batch median rose 0.03 ms. Tail variation warrants repeated measurements before drawing a speed conclusion. Chromium 156 at 1440×900 and 390×844 and Linux WebKit 26.5 at 1024×768 imported all six pins and exported six staff cards. The downloaded HTML loaded in fresh pages with networking disabled. All six clips drew and scrubbed to .20 s. Physical iPad Safari, reopening a file from Files, paper sizing, player visibility and independent coaching grades remain unverified.

Recommended next engineering task, subject to authorization, is to capture matched guard and backfield observation streams across inside zone and play action before migrating a single linebacker trigger. Keep the defense's assignment, athlete attributes, seed and alignment constant and measure the first cue, delivered observation and commitment separately.

## MIKE first-step comparison

At 5c579c6, [controlled tests](../../tests/linebacker-evidence.test.mjs) reproduce **two current-path violations**. The tests intentionally characterize existing film. Passing them confirms reproduction. The football requirement for identical early decisions still fails in 03A #1 and 04A #25. Case 03A #2 has only a fixture contract.

First and 10 at own 30, HS left and right, seeds 0 and 27, Cover 3 MIKE with hookRight and no path. Defaults coverage 18, fit 11, blocking 8 and play 6. A Node-only loader records all 22 positions, ball, Mike speed, contact and goal immediately around the ordinary decision call before blocking. It instruments a separate module URL, restores fixture presets and checks the Inside film against the untouched module. Current markers represent visible evidence for this test. No claim about real visibility.

| Pair | Equal evidence | First difference | Left hash seed 0, depth in yards |
|---|---|---|---|
| Inside Zone vs synthetic play action using Inside tracks and Boot timing, reads and fake | Decision 1, including guards, back, QB and ball | Tick 1, fit step vs hook drop. End-of-tick blockers already differ so no longer prefix claimed. | From 4.60, goals 4.12 vs 8.00, actual 4.538 vs 4.616. |
| Boot vs same Boot with only fake set to zero | First nine goals and steps and decision 10 positions | Tick 10, 0.167 s, scripted bite vs hook | From 4.790, goals 3.05 vs 8.00, actual 4.705 vs 4.817. |

**Control.** The fixture-only read holds unknown for an obscured mesh. Use frame 36 Inside tracks and substitute only the marker location at the QB or RB. Exact coincidence with just one represents clear possession in this synthetic drill. At delivery tick 36 or 42, move intent changes to fit on give or retain hook on retention. Retention alone does not establish a pass. No physical execution or calibration claimed. Explicit force C-right stays in the planner. A called rush follows its path with identical first ten steps across Boot flags.

**Migration boundary.** Simulation initializes fits only on runs, configures coverage by pass eligibility, dispatches different flow and coverage updates, then selects the fit via isRun or a scripted bite via fake. Removing the bite alone leaves tick 1 wrong. Simply toggling isRun would also affect protection, contact and ball execution. Keep authoritative world state separate. Next isolate a versioned read for unblocked auto hook linebackers with a common pre-snap assignment and bounded delivered guard, back and possession evidence. Compare intent in shadow before enabling movement. Preserve paths, blitz, locks, explicit jobs and RPO precedence. Add equal-prefix checks on the new version and retain these old-version traces. No engine, pin or export changes here.

**Verification.** On codex/practice-period-packs, local and origin started at 5c579c6. All 14 focused checks passed. npm run verify passed with 77 assets, 615 tests, zero failures or skips and 9,672 formation matchups. No runtime edits or benchmark changes. Physical iPad, offline Files, measured printing and independent coach review remain open.

## Shared hook shadow read

Starting checkpoint fc2dd08 on codex/practice-period-packs. [Offline read](../../scripts/hook-shadow.mjs) · [Reproduce with the linebacker tests](../../tests/linebacker-evidence.test.mjs). This supersedes the single-sample possession stub. No production caller. **Live failures remain** in 03A #1 and 04A #25. 03A #2 has controlled and synchronized film evidence only.

One reader per snap for the fixed Cover 3 auto hookRight MIKE gap fixture. The caller supplies own landmarks, snap alignment, current visible LG, RG, RB, QB and optional ball coordinates, tick and current physical contact. The reader copies only permitted points into a one- or seven-slot ring. No call type, fake flag, carrier ID, route samples, future block state or RNG. Out-of-order ticks reject. Skipped samples stay unknown. Contact suppresses the target immediately. The pre-block probe withholds the older ball position. Synchronized film uses same-frame ball and player positions.

The read reports observation, delivery and evaluation ticks, previous and current job, reason and detached intended target. The read landmark is the starting spot. A shuffle changes that landmark once relative to alignment. This is a proposed intent, with no actual movement integration, no persistence tuning and no independent validation.

| Evidence | Installed drill assumption |
|---|---|
| Both guards step the same way with combined lateral displacement at least 1.18 yd from snap | Existing runCue threshold. Require RB displacement of at least 0.5 yd in that direction before shading 0.22 yd laterally. Opposing flow cancels the shade. A pull alone cannot confirm run. |
| Unique visible ball marker at RB | Aim for the installed fit landmark. Missing or coincident backfield markers cannot establish possession. |
| Unique marker at QB with preceding delivered QB/RB separation at most 2.5 yd | Retain hook as a provisional response. This is not proof of a pass. Snap possession alone is insufficient. |
| Zero or six ticks of delivery delay | Synthetic comparisons at 60 Hz, with no added reaction timer. Marker coincidence assumes clear visibility and exact coordinates. Neither this nor the distance thresholds are calibrated. |

### Reproduction and limits

Run `node --test tests/linebacker-evidence.test.mjs`. Cover 3, first and 10 at own 30, both HS hashes, seeds 0 and 27 unless noted.

- The synthetic Inside pair has identical first visible keys. Shadow goals agree through 1 + delay. The live targets differ at tick 1. Boot flag controls agree in shadow for all ten recorded ticks while live targets separate at 10. These tests compare equal prefixes only.
- In the controlled Inside possession pair, withhold the ball until 36 and change only the visible ball marker then. First differing intents occur at 36 or 42 according to lag. A hidden or overlapping ball permits no confirmed fit. Opposing lateral controls introduce matching movement at 20, shuffle at 26 and withdraw at 27 when conflicting evidence arrives. Missing, mutated, stale and repeated samples and manual assignments have separate checks.
- In actual synchronized Inside film, the first matching flow cue at 19 delivers at 25. The give at 36 delivers at 42. Seed 0 is blocked at 42. Seed 27 gets one fit intent before contact at 43. Both hashes agree. Stock Boot remains reading through 48. This is a limitation. The absence of a fake flag cannot supply a positive drop key.
- Do not feed recorded later positions into live movement. Changing Mike's first step may alter later blocking. Before enabling any versioned behavior, test a visible QB retreat and pass-set cue against draw and misleading flow, define carry and recovery limits, and compare contact and hook depth with coaches. Current scope excludes general assignments, match locks, motion changes, RPO, live occlusion and collision handling. Continue to keep the iPad, offline Files and measured print gates open.

**Shadow verification.** 21 focused tests passed. Full npm run verify passed with 77 static assets, 622 tests, zero failures or skips and 9,672 formation matchups. No deployed or timing-sensitive engine code changed. Local and remote matched at intake.

## Pass-set comparison

Continuation from bb1767f on codex/practice-period-packs. This extends the offline [automatic MIKE hook read](../../scripts/hook-shadow.mjs) only. It supersedes the Boot waiting result above. Default film and the live failures for #1 and 04A #25 remain unchanged.

### Read and timing

The earlier guard/back lateral disagreement persisted on Boot and Mesh even when both guards were setting. For this drill, contact, missing backfield information and unambiguous possession retain priority. Then compare current delivered coordinates with snap alignment. Require QB retreat of at least 1 yard, neither guard farther than 0.25 yard upfield and combined guard retreat of at least 0.25 yard. Two consecutive qualifying samples allow a provisional drop toward the installed hook before lateral-flow evaluation. A retreat alone cannot select it. Missing evidence interrupts confirmation. These are synthetic coaching choices, with no new RNG or physical movement.

An initial 256-film sweep exposed Boot seed 17 on both hashes. Combined guard retreat fell just under 0.25 at observation 49, making Mike abandon his drop at 55 and resume at 57. Now an established drop can persist while combined retreat stays nonnegative and the other criteria still hold on consecutive samples. New evidence of a give or contact bypasses persistence. Repeating the sweep changed only these two traces, removing the interruption. The scripted signal does not establish pass certainty.

### Evidence and reproduction

Run `node --test tests/linebacker-evidence.test.mjs` and `node scripts/review-hook-shadow.mjs > hook.csv`. The latter replays four stock calls versus Cover 3, first and 10 at own 30, both HS hashes and seeds 0–31. It reports the first 66 ticks of intended assignments with a six-tick delay. It cannot grade changed live movement.

| Scenario | First cue and result |
|---|---|
| Matched synthetic dropback and deceptive draw, both hashes | Same guard set and retreat from 20, drop at 21 with zero lag or 27 with six. Same decisions until only the draw shows an RB handoff at 30. First divergence at 30 or 36, fit versus continued drop. |
| Weak and interrupted cues | Retreat 0.99, combined set 0.24, one guard too far forward or missing guard cannot justify a drop. Contact, a missing sample or skipped ticks interrupt the sequence. |
| Boot, 64 films | First drop 43–46, maintained through 66. |
| Mesh, 64 films | First drop 51–65, maintained through 66. |
| RB Draw, 64 films | First fit at 54 from visible handoff at 48. These stock sets differ from Mesh. Only the synthetic pair establishes matched evidence. |
| QB Draw, 64 films | Remains in read through 66. No early pass drop, but no positive QB run release either. |

**Open work.** Scope is MIKE on the installed hook, not all defenders. The next comparison should separate a visible upfield keeper from retreat, drift and Boot with matched initial samples. Preserve hook depth until an authorized release. Grade timing with coaches before versioned live integration. No independent validation, physical Safari, offline Files or paper sign-off.

**Verification.** 29 focused tests and npm run verify passed. 630 tests, zero failures or skips, 77 assets and 9,672 formation matchups. Review script reproduced all 256 comparison rows. No runtime code or replay version changes.

## QB keeper comparison

Starting at 9235757 on codex/practice-period-packs, this follow-up supersedes the earlier QB Draw waiting result. Only the offline automatic MIKE hook drill changes. Run `node --test tests/linebacker-evidence.test.mjs` and `node scripts/review-hook-shadow.mjs > hook.csv`. No new dependencies, live decision changes, replay versions or movement updates.

**Rule.** Use the current and preceding delivered marker samples, never the call name, scramble state, future track, QB rating or carrier ID. Require unambiguous ball coincidence with the QB for four consecutive samples. Each of the three intervals must advance at least 3 yd/s upfield with forward displacement greater than lateral displacement. Require at least one yard of net advance from snap and a position no deeper than 2.5 yards behind the line. Select the assigned gap landmark, without changing gap ownership or chasing the QB. This provisional fit precedes the weaker QB retention inference. Contact suppresses intent. A visible give takes precedence. A missing marker, skipped sample, reversal or lost possession breaks the chain. One prior sample and a saturated counter supplement the bounded delay ring.

**Paired tests.** Cover 3 versus QB Draw, first and 10 at own 30, both HS hashes. Controlled tracks start at depth 2.75 with identical evidence through tick 19. From 20, change only the synchronously observed QB and ball positions. A 0.10 yard forward and 0.02 lateral step per tick first fits on observation 22, delivered at 22 or 28 with lag zero or six. Hold the other tracks to the same decision prefix. Neither lateral direction at 0.11 lateral and 0.10 forward, drift at 0.04 forward, retreat, nor a deeper climb reaching only 4.1 yards behind the line triggers a fit. Missing, overlapping or interrupted evidence cannot bridge to a fresh fit. Tests check intended targets, not simulated yards.

**Stock film.** Expanded review from 66 to 90 ticks at six ticks of delay, same hashes and seeds 0–31. In all 64 QB Draw samples, evidence at 60 prompts fit intent at 66. Mike subsequently encounters a block on 22 and stays in fit on 42 through 90. All 64 RB Draw samples first fit at 54. No fit on 64 Boot or 64 Mesh samples. Boot drops at 43–46 and Mesh at 51–65. These are repeated samples from four calls, not independent football accuracy estimates.

**Limits.** Thresholds are synthetic. Repeated marker coincidence assumes perfect visibility. A fast climb into a throw may draw a false step. The model does not decide when to pursue beyond the fit or guarantee a tackle. The comparisons use recorded positions that would change if Mike actually moved differently. Keep the live #1 and 04A #25 failures open. Before live integration grade timing, physical recovery, assignment priority and contact with coaches. Physical Safari, offline Files and measured wristband gates remain open.

**Verification.** 34 focused checks passed. npm run verify passed with 635 tests, zero failures or skips, 77 assets and 9,672 matchups. Repeated CSV matched byte for byte. Compared with the prior review, all 192 non-keeper intent sequences matched through tick 66.

## Counter and counter play action

Starting at cb4d0ec on codex/practice-period-packs. [Offline read](../../scripts/hook-shadow.mjs) · [Focused checks](../../tests/linebacker-evidence.test.mjs). This is one guard-first interpretation for automatic Cover 3 hookRight MIKE. The live runCue already detects pulls. The shadow comparison previously left Mike reading through the pull. Only the shadow now makes this provisional lateral adjustment.

**Policy.** Physical contact, visible possession and sustained pass-set checks retain precedence. Use delivered displacement from snap. Reuse runCue's more than 0.50 yard retreat and at least 0.95 lateral yards, narrowed to LG moving right or RG moving left. If both guards retreat over 0.50, withhold a pull decision. Two consecutive qualifying observations on the same side permit a single 0.22-yard lateral target from alignment. Neither successive samples nor a back moving the opposite way increase that distance. A back displaced at least 0.5 yard labels agreement or conflict. It cannot confirm possession. These are drill assumptions. One previous side and timestamp suffice. Skips, contact and missing samples break confirmation.

**Controlled comparison.** Run `node --test tests/linebacker-evidence.test.mjs`. First and 10 at own 30, both high school hashes, both Counter directions, seeds 0 and 27. For the synthetic play fake reuse actual offensive tracks and change only the ball marker from observed tick 36 to coincide with the QB. Stop at delivered observation 37. No claim that two stock animations have the same keys.

| Case | Evidence and result |
|---|---|
| 03A #3 | Identical targets through observation 35. Shade at 16 or 22 with zero or six ticks of delay. First differing intent at 36 or 42. Visible give selects assigned gap. Fake withholds fit and retains hook by 37 or 43. This isolates the read, without new ball physics. |
| 03A #4 and 04A #26 | Both stock back tracks oppose the pull at observation 24. Controlled agreeing and opposing backs produce distinct evidence labels and the same lateral goal. The guard-first philosophy is fixed for this experiment. |
| 04A #27 | Shallow, narrow, alternating, ambiguous and interrupted pulls stay unconfirmed. After a skipped sample, right cues at 16 and 17 permit shade at 17. Opposite cue at 18 cancels, 19 confirms left, visible give at 20 supersedes it. No global commitment rule. |

**Stock review.** Run `node scripts/review-hook-shadow.mjs > hook.csv`. Six calls, both hashes, seeds 0–31, six-tick delay, through tick 90. All 256 previous rows remained identical. In 128 additional Counter films the first shuffle is at 21–23 and fit at 42. Recorded block contact supersedes intent at 44 on Counter left and 50 on Counter right. This is evidence of limited time to execute. The reader cannot establish whether a changed live defender would reach the gap or encounter identical contact.

All four cases remain partial pending integrated decisions. No production module, save, replay or version changes. No independent coaching or physical device sign-off. Retain the existing release gates.

**Verification.** 44 focused checks passed. npm run verify passed with 645 tests, no failures or skips, 77 static assets and 9,672 formation matchups. Compared 384 distinct review rows with the 256-row baseline.

## Chip or stay in

03A #18 · [Regression tests](../../tests/te-pickup.test.mjs) · [12 playable pins](../examples/te-pickup-review.json)

Import the script through Practice → Script settings and sharing → Import script. Open on field and run each rep. Compare quick chip, firm chip and stay-in in each group of three. Watch Y and the man defender from 0.25 to 0.50 seconds. Reps 1–6 use the left HS hash, 7–12 the right. Each hash starts with a 4–3 end and then a 3–4 outside linebacker.

Wing Chip Sail, first and 10 at own 30, coverage 18, run fits 11, blocking 8, play 6. Pins use seed 27. Tests also use 0. All 24 films retained man responsibility for Y up to the throw. At 60 Hz the two chips made contact on tick 4 and released on ticks 14 and 28. Y first moved differently at tick 15. Neither intent nor defender position diverged until tick 22 for ends and 26 for linebackers, exactly when the sample arrived.

Stay-in protection moved Y differently from tick 1. Blockers step after capture, while route runners step before it. The defender first moved differently at tick 8 or 12. To isolate the hidden assignment, the controlled test also held Y at his tick 14 location through tick 60 versus replaying his quick release. Both tracks produced identical reads with the blocking flag on or off. Intent separated between tracks only at tick 22 or 26.

This controlled hold tests the observation ring and man leverage without simulating a second blocking collision. Assignment retention alone cannot establish useful leverage or independent football accuracy. No engine or replay change.

Verification passed all 29 focused tests and npm run verify (675 tests, zero failures or skips, 77 static assets and 9,672 matchups). Physical iPad, offline Files and actual-size printing checks remain open.

## Delayed screen

03A #6 · [Four timing tests](../../tests/delayed-screen.test.mjs) · [Six practice reps](../examples/screen-timing.json)

First and 10 at own 30, both HS hashes, seeds 0 and 27, Cover 1 WILL on RB, coverage 18, fits 11, blocking 8 and play 6. The comparison uses Mesh passing logic with the Middle Screen alignment, QB and downfield paths. The back stays stationary as a route runner and the line has no escort paths. This control isolates the cues better than stock Mesh.

| Comparison with matched dropback | First visible change | Defender response |
| --- | --- | --- |
| Middle Screen | All frames matched through tick 18. RB steps at 19. | W changes width on tick 19 at the same depth. |
| Middle Screen with stationary RB | All frames matched through tick 33. LG releases at 34. | W still matches the control at 34. |

In all four pairs of comparisons, W retained RB through tick 34. No earlier pursuit appeared. The special backManPoint rule uses current movement immediately, including velocity projection. This does not test a human recognition delay. Both backs were nonblocking, so this comparison leaves the private isBlocking check unresolved. Screen escorts can also affect hold time in other contact situations. Zone responses and other pressures remain unverified. No runtime or replay changes.

Import the script in Practice and open on field. Reps 1–3 use the left hash and 4–6 the right, all pinned to seed 27. Run each, pause near 0.30 s and step one frame at a time through 0.57 s. Compare W and RB first, then the guards. The stationary screen is a timing control only. All six reimported films matched the fixture frames.

Verification passed four focused cases and npm run verify (679 tests, 77 static assets, 9,672 formation matchups). Physical iPad, offline Files, measured printing and independent coaching checks remain open.

## Bubble first step

**03A #7 fails on the current engine.** [Eight paired tests](../../tests/bubble-first-step.test.mjs) preserve the reproduced v6 behavior for replay compatibility. [Eight practice reps](../examples/bubble-first-step.json) pin seed 27. Tests also run seed 0. First and 10 at own 35 on both HS hashes, coverage 18, fits 11, blocking 8.

Each pair uses the same personnel, paths, assignments and initial coordinates. The control gives on Trips Right Inside with the Bubble setup retained. Only the offensive call ID changes. The test compares actual offense and ball coordinates every frame through tick 17. On Overload, internal match links already differ at snap. They are diagnostic metadata unavailable as a visible offensive key.

| Evidence at 60 Hz | Cover 3 | Overload |
|---|---|---|
| First defender movement difference, tick 1 | FS, both corners, nickel and SS | FS, both corners and nickel |
| FS depth gained by tick 17, left / right, seed 27 | 1.05 / 1.07 yd on RPO | 0.93 / 0.98 yd on RPO |
| First ball difference, tick 18 | Mesh animation | Mesh animation |
| RPO decision, tick 36 | Give | Pull |

FS held his initial depth on every control. The expected invariant is equal first steps until relevant evidence differs. This establishes a premature response to the play type. It does not establish foreknowledge of the eventual quarterback decision. The different ball animation also precludes treating the full mesh as identical.

In simulation.js, hasPassRoutes enables live coverage reads and contact for RPOs. Before the decision, defensiveGoal routes ordinary runs to runFitGoal while fitsDuringMesh excludes these defensive backs on the bubble. observeRpo runs after defender movement. Changing the world flag or forcing all players to fit could break actual coverage and contact. Preserve historical dispatch. Next compare FS intent offline using the same deep assignment, observed releases and mesh evidence on both calls. Require equal intent through tick 17, a later observable positive control and preserved manual assignments before considering a versioned live change.

Import through Practice → Script settings and sharing → Import script. Open on field and run. Compare each odd rep with the next even rep near 0.28 s. Left hash comes first, then right. Cover 3 precedes Overload on each hash. Inspect FS depth separately from throw success.

Verification passed eight characterization tests and npm run verify (687 tests, 77 static assets, 9,672 formation matchups). The causal requirement remains failed. Independent coaching review, physical iPad, offline Files and measured printing remain open.

## Bubble post shadow

Historical checkpoint a3083d4. The [follow-up](#delayed-fake-and-two-seams) supersedes this offline rule and timing.

[Offline rule](../../scripts/bubble-post-shadow.mjs) · [Regression tests](../../tests/bubble-post-shadow.test.mjs) · [Practice controls](../examples/bubble-first-step.json)

Run `node --test tests/bubble-post-shadow.test.mjs`. Reuse the eight pinned setups above with seeds 0 and 27. Only FS on automatic deep middle cap is supported. Decline incompatible assignments including fixed alignment, drawn paths, man, pole, explicit match, gap and run jobs. No random draws. The read receives detached H, QB, RB and ball coordinates with a tick. It never receives the play call, match links, future tracks, RPO review or carrier flag. Assume all four markers are visible. Retain at most eight samples including the previous one.

Start at the installed post landmark. Use the middle third and the existing vertical projection thresholds for H alone (depth at least −0.95 yd, projected depth 4.35 yd, projection 0.33 s capped at 3.1 yd, upfield speed above both 2.4 yd/s and 72% of lateral speed). Protect over H if he rises inside that lane. The drill does not distribute other threats. For support require two consecutive observations of ball within 0.25 yd of RB and RB at least 1.5 yd from QB with increasing RB depth. Shade behind the back within the middle third at original FS depth. This remains deep support. No tackle, actual movement, full possession adjudication or permanent assignment transfer is simulated. These synthetic thresholds and the six-tick delivery delay require grading.

| Check | Result through tick 70 |
|---|---|
| All matched pairs, both HS hashes | Identical available inputs through tick 17. Different ball drawing at 18 never suffices. Identical delayed intentions through 51. |
| H release | Left hash caps at tick 36 (seed 27) or 38 (seed 0). Right hash H stays outside the middle third. |
| Cover 3 | Both give. Instructions agree through 70. |
| Overload | First allowed difference at 52. Give shades behind RB using observations 45 and 46. Pull keeps protecting H or the post. |
| Zero-delay control | Every delayed instruction equals the immediate one six ticks earlier. Support first possible at 46 on these films. |
| Interrupted evidence | Skipped and missing samples cannot confirm possession. Recovery requires consecutive evidence. Input and output mutations do not change stored samples. |

For coach review compare reps 3–4 and 7–8 around 0.60 and 0.87 s. Practice still shows historical movement. Check whether a delayed fake with the same apparent ball proximity could wrongly release deep help before considering gameplay. Test renewed separation and competing seams. No live engine, physics, serialization or version change. 03A #7 remains a live failure.

Verification passed 10 focused cases and npm run verify (697 tests, 77 static assets and 9,672 formation matchups). Independent coach grading and physical iPad, offline Files and print checks remain outstanding.

## Delayed fake and two seams

[Offline policy](../../scripts/bubble-post-shadow.mjs) · [Tests](../../tests/bubble-post-shadow.test.mjs) · [Eight comparison pins](../examples/bubble-first-step.json)

At a3083d4 a synthetic ball near RB for two samples behind the line changed the safety goal from H at 21 yards to support at 14 yards, then back on the next sample. The old drill ignored Y. This is a failure of the offline proposal. It does not demonstrate a particular live play-action animation.

The revised read applies the same observed vertical test to H and Y. Shade one rising seam or split two at their midpoint at post depth. The midpoint does not guarantee either route is covered. With neither threat confirmed, retain the post. Require both ball and RB strictly beyond the line across two consecutive delivered samples, each gaining depth, alongside the previous proximity and QB separation checks. Missing history interrupts confirmation. This is a conservative coaching experiment. A draw, lateral or loose ball can still mislead it.

| Comparison | Observations and decisions |
|---|---|
| Mirrored synthetic pair, delays 0 and 6 | H and Y rise at 7.5 yd/s at lateral offsets −3 and +5 yd or their mirror. Ball follows RB on ticks 20–21 behind the line. Fake returns to QB on 22 while give stays with RB. At tick 25 RB is exactly on the line. Both decisions split until the second positive-depth sample at 27, delivered at 27 or 33. Only the give earns support. |
| Stationary ball, absent H | Y draws the cap alone. Losing Y evidence returns unknown. A stationary ball beside moving RB cannot confirm support. |
| Pinned HS films through tick 84 | All pairs stay equal through tick 79 at seed 27 and 80 at seed 0. Both Cover 3 gives match throughout. Overload separates on tick 80 or 81 respectively. The pull never earns support in this interval. |

Compare reps 3–4 and 7–8 around 1.33 s at seed 27. Practice shows the original film only. The offline support instruction moved from tick 52 to 80–81 (0.47–0.48 s later). Measure downstream reach and missed leverage before considering integration. These are intent comparisons only. No new delay, gameplay, storage or replay version was installed. The live 03A #7 failure and independent grading, iPad, offline Files and print gates remain open.

Verification passed 23 focused Bubble tests and npm run verify (702 tests, zero failures or skips, 77 assets and 9,672 matchups).

## Support reach

[Offline execution](../../scripts/bubble-support.mjs) · [22 comparison tests](../../tests/bubble-support.test.mjs) · [Practice controls](../examples/bubble-first-step.json)

Run `node --test tests/bubble-*.test.mjs`. Use the eight reps above, both HS hashes and seeds 0 and 27. Start FS at rest at the recorded alignment. Feed the post read only delivered observations. Compare its two-seam rule under the old possession threshold and the line-crossing threshold with the same six-tick delay. Keep the existing slot-based speed roll and carry velocity through each 60 Hz step using BB-FI-02A stepPursuit and physical field bounds. This models unobstructed travel without contact or feedback to the recorded offense. Live v11 movement and historical film remain unchanged.

**Recorded interval.** All 12 give tracks switch at 52 versus 80–81. Neither rule comes within the 1.34 yd outer runContact range before these short plays end. The later defender stays downfield of the back and never comes within 0.10 yd of his changing support goal. Three early tracks reach it. Ending short of the safety does not prove he failed. The four pulls never trigger support. The test checks speed, vector changes, position integration and identical early movement.

**Separate straight extension.** Reps 3 and 7, seed 27, Overload. Retain samples through tick 84, freeze other keys and move RB and ball together straight upfield to the first step at or beyond FS starting depth (14.75 yd). Test speeds are stress inputs. They do not model a new acceleration curve or athlete rating. Use the pursuit forecast's 0.10 yd landmark tolerance and separately grade current separation. A player inside the outer contact range has no guaranteed tackle.

| Speed (yd/s) | Runner depth crossing tick | Left FS arrival early / later | Right FS arrival early / later | Right final lateral gap early / later (yd) |
|---|---|---|---|---|
| 6 | 218 | 114 / 151 | 128 / 182 | 2.05 / 2.05 |
| 8 | 184 | 114 / 151 | 128 / 182 | 2.05 / 2.08 |
| 9 | 173 | 114 / 151 | 128 / missed | 2.05 / 2.75 |

Both rules reach contact range in all three left extensions and none on the right. These are the same call on different hashes, not reflected coordinates. On the right RB runs near x = 10.94 yd while the support target stops at x = 8.88 yd. Earlier recognition cannot close that geometric gap. Review the assigned alley and force players and whether either has leverage before changing FS responsibility. No inference about actual tackle success or whole-defense failure. The live 03A #7 defect, coach grading and physical device, Files and print gates remain open.

Verification passed 45 focused Bubble tests and npm run verify (724 tests, zero failures or skips, 77 assets and 9,672 formation matchups).

## Outside support

[17 checks](../../tests/bubble-outside.test.mjs) · [Offline analysis](../../scripts/bubble-outside.mjs) · [Practice reps](../examples/bubble-first-step.json)

**Recorded evidence.** Reps 3 and 7 are matched Inside Zone give controls against Overload, left and right HS hashes respectively. Both use Box. In the run plan RE and SS share right C force. RE is named on the right declaration. There is no right alley job. The nickel holds the opposite alley. RCB has Z in the pass call and deep responsibility on the declared run. Never count him as a free force replacement. The actual FS makes first contact on both hashes in both seeds. Unlike the offline FS drill, the live defender can pursue before the ball crosses the line.

| Seed | RE and SS leave force | First SS block | First RE block | FS first contact |
|---|---|---|---|---|
| 27 (pins) | 82 | RG 109 | RT 109 | 114 |
| 0 | 83 | RT 107 | RG 111 | 115 |

Review Practice at 1.37, 1.82 and 1.90 s on seed 27. From tick 84 through the recorded end, all three outside candidates stay beyond 1.34 yd of RB. The corner remains unblocked. A free player can still be too far away.

**Conditional extension.** Sample actual defender positions at 83–84 for initial velocity. As in the support drill, extend RB straight from tick 84 to original FS depth. Use seeded slot speeds, pursuitPoint from current movement and stepPursuit with no subsequent contact. Exclude a retained match, existing block, explicit path or run role, and force without recorded release. Require the back beyond the deep release gate with the ball. This reads the English release notes for these pinned controls only. It does not establish causal unlock timing for man coverage. A full-speed straight-line distance bound grades feasibility separately from actual steps. Later recorded blocks are not transplanted to synthetic paths.

| RB pace | Rep 3 left in range | Rep 7 right in range | RCB right first tick, seeds 0 / 27 |
|---|---|---|---|
| 6 yd/s | RE, SS | RE, SS, RCB | 136 / 132 |
| 8 yd/s | None | RCB | 150 / 141 |
| 9 yd/s | None | None | Never |

Left RCB cannot enter range even under the optimistic speed bound. Right RCB misses at 9 yd/s by the modeled path (minimum separation 1.89 / 1.67 yd). The distance bound does not rule out a better angle. This is reason to compare angles, not permission to abandon Z or widen the FS. No tackle, release authorization on a pass, or successful team coverage inferred. The live #7 failure and independent coach, iPad, Files and measured print gates remain open.

Verification passed 62 focused Bubble checks and npm run verify (741 tests, zero failures or skips, 77 static assets and 9,672 formation matchups).

## Corner angle

[13 checks](../../tests/bubble-angle.test.mjs) · [Offline comparison](../../scripts/bubble-outside.mjs) · [Practice controls](../examples/bubble-first-step.json)

Use the same matched gives, seeds, hashes, contact radius and terminal depth as Outside support. Compare the existing pursuitPoint with an optional RCB-only target halfway between that hip landmark and a straight velocity projection. Search one to 63 ticks for the first projected point inside speed × time plus 1.34 yd, using the last projection if none qualifies. This optimistic aim does not confer reach. Execute with stepPursuit and inherited velocity. The horizon, equal weighting and immediate delivery are experiment assumptions. No performance or human calibration claim.

At tick 84 exclude a retained Z match, missing preceding ball evidence, block or drawn path. Require the installed RCB man target Z and RB with ball beyond the deep release gate. This gate is for recorded give controls only. It cannot prove the original decision to leave man was authorized. Neither the opponent call nor the future path enters the aiming function. The harness supplies a straight run or a synthetic inward turn of 45 degrees over 12 ticks at constant speed. Positions, targets and velocities match through tick 108. Runner position and aim first differ at 109. Other outside defenders keep their existing targets.

Minimum distance to the runner in yards on rep 7, installed / blended

| Pace | Straight 0 | Straight 27 | Cut 0 | Cut 27 |
|---|---|---|---|---|
| 6 | 0.46 / 0.41 | 0.45 / 0.40 | 0.46 / 0.41 | 0.45 / 0.40 |
| 8 | 1.01 / 0.79 | 0.84 / 0.75 | 2.60 / 2.36 | 1.93 / 1.65 |
| 9 | 1.89 / 1.27 | 1.67 / 1.15 | 4.00 / 4.09 | 3.54 / 3.47 |

Both 9 yd/s straight misses reach range at ticks 155 and 145 respectively. Neither angle reaches the faster cutbacks. The seed 0 fast cut worsens by about 0.09 yd. Full projection and switching back to the hip above 2.25 yd/s lateral speed both worsened both fastest cutbacks in exploratory runs. Rep 3 remains outside range throughout. These are paired, deterministic experiments on the same fixtures used to choose the blend. Independent validation remains open.

Review reps 3 and 7 at 1.40 s in Practice for starting geometry only. The extensions do not play in the app. No live changes, no automatic reassignment and no tackle credited. Next isolate the Z release decision before applying pursuit. The live 03A #7 defect and coach, physical iPad, offline Files and print checks remain open.

Verification passed 75 focused Bubble checks and npm run verify (754 tests, zero failures or skips, 77 static assets and 9,672 formation matchups).

## Corner release

[Offline reader](../../scripts/bubble-release.mjs) · [17 tests](../../tests/bubble-release.test.mjs) · [Practice controls](../examples/bubble-first-step.json)

The corner angle comparison above used the recorded defender at tick 84 and immediate runner updates. This follow-up starts at rest at the snap, uses stepPursuit throughout and delivers positions with the ordinary corner delay (seven ticks at 60 Hz). These differences prevent attributing the entire effect to release timing. No live assignment change or replay migration.

**Drill rule.** Track Z using insideLeverage. Keep a detached nine-sample ring. Use the initial Z alignment until movement is delivered. Assume the corner can see Z, QB, RB and ball. With run support explicitly permitted in the drill, use the same two-sample beyond-line confirmation as the safety. Both RB and ball must advance beyond the line, within 0.25 yd of each other and RB at least 1.5 yd from QB in both samples. Release once. A hold prevents release. Missing evidence breaks confirmation. After release, project RB displacement over the observation lag and use the installed or blended pursuit target. Missing RB samples pause targeting without resetting velocity. The experiment ends with a single runner and does not handle subsequent transfers, fumbles or contact. Exclude press, fixed alignment, drawn paths and incompatible jobs.

**Matched evidence.** Reps 3–4 and 7–8, both HS hashes, seeds 0 and 27. The real pull changes Z's path, so compare movement only through delivery of the first changed Z position. The corner retains Z through the sampled pull (tick 84). In the synthetic fake, use the give tracks throughout but move the ball marker to the QB at tick 46. This is an observation test, not a physical fake animation. Positions and intent match until give release at 81 (seed 27) or 82 (seed 0), using observations through 74 or 75. Missing the preceding ball sample postpones release one tick. In the extension the turn starts on tick 109 and first changes aim at 116.

**Right hash, rep 7.** Minimum separation in yards from tick 85 until original safety depth, blended angle. No subsequent blocks. Contact range is 1.34 yd.

| Pace | Prior film start straight, seeds 0 / 27 | From snap straight, 0 / 27 | From snap cut, 0 / 27 |
|---|---|---|---|
| 6 | 0.41 / 0.40 | 0.51 / 0.44 | 2.08 / 1.23 |
| 8 | 0.79 / 0.75 | 4.43 / 3.96 | 7.86 / 7.16 |
| 9 | 1.27 / 1.15 | 5.95 / 5.51 | 9.67 / 9.04 |

Only the slow straight runs and one slow cut enter range with the blend. The installed angle also misses that cut. No left-hash extension enters range. At 1.40 s in rep 7 seed 27 the recorded corner is at (19.03, 4.58) versus (24.02, 2.80) in the offline trial. Inspect Practice for recorded alignment only. The previous angle results cannot establish reliable outside help. Isolate inherited position, velocity and delivery delay before considering a change. The live 03A #7 defect, independent grading, physical iPad, offline Files and printing remain open.

Verification passed 92 focused Bubble checks and npm run verify (771 tests, zero failures or skips, 77 static assets and 9,672 formation matchups).

## Corner controls

[Fixture and comparison](../../scripts/corner-comparison.mjs) · [24 checks](../../tests/corner-comparison.test.mjs)

The earlier comparison changed three inputs together. At tick 84 hold the runner path, speed roll, blended aim and movement math fixed. Cross recorded vs from-snap position and velocity independently with zero vs seven ticks of runner delay after tick 84. Hybrid starting states are diagnostic controls only. Both endpoints reproduce the full traces' minimum separations exactly in all 24 combinations of reps 3/7, seeds 0/27, three speeds and straight/cut. No fabricated movement is written into film.

Rep 7, seed 27, straight 8 yd/s. Starting at the Z-tracking state gives 3.964 yd minimum separation. Substituting only film position gives 0.762, only velocity 3.673, and only immediate delivery 3.969. Across the eight fast rep 7 cases, the position swap reduces the gap by over 3 yd, the velocity swap changes it by less than 0.5 and the delivery swap by less than 0.05. This isolates the combined lateral and depth difference. It does not justify using film position or eliminating observation delay. Next test controlled inside leverage without releasing Z early.

## Patient inside technique

[Offline reader](../../scripts/bubble-release.mjs) · [16 checks](../../tests/corner-leverage.test.mjs) · [Practice alignments](../examples/bubble-first-step.json)

The prior drill ran downhill at snap toward Z's original position, even before any post-snap motion was delivered. On a synthetic straight vertical at 8 yd/s the corner fell 2.81–2.89 yd behind Z in depth. During the observed short release on the left hash he also crossed outside Z by 0.02–0.04 yd. These are observations of the offline reader executed with pursuit physics, not findings about every live man assignment.

With patient enabled, wait at alignment for the first pair of delivered samples. Aim up to one yard inside Z toward the center. Project inward movement for the seven-tick delivery interval. Avoid projecting an outside move beyond Z. On a rising stem keep at least alignment depth as the target and project two intervals from the observed position (one for delivery and one for anticipation) plus the existing 0.65 yd. For identical successive coordinates aim two yards above Z. All controls are synthetic modeling choices. Preserve velocity, delay, speed, the give confirmation and coach hold. The default offline comparison and live engine remain unchanged.

**Results on both hashes, seeds 0 and 27.** Minimum cushion on the straight vertical is now 0.75–0.78 yd. On a synthetic vertical restart after tick 40, intent stays equal to the stop through 47 and changes at 48. The corner stays inside but still trails by up to 0.44 yd in depth on the left. The tighter 0.85 yd stop cushion tried first worsened the restart. At the selected cushion the settled Z has 2.24 yd separation instead of 0.74. This is a real tradeoff. A position marker does not establish a throwing window.

The matched fake and explicit hold retain Z. Give release remains tick 81 or 82. All 24 paired run paths reduce minimum separation. Both slow right-hash cuts now enter range, versus one previously. Fast right-hash straight paths at seed 27 improve from 3.96 to 2.59 yd at 8 yd/s and 5.51 to 4.24 at 9 yd/s. Neither reaches the 1.34 yd threshold. No left-hash arrival. No actual tackles or independent coaching validation inferred.

Review the original setups in Practice reps 3 and 7. The experimental tracks are offline only. Next test short-route exposure against the same visible stem. Keep the live 03A #7 failure, physical Safari, offline Files and printing checks open.

Both checkpoints passed 132 focused Bubble and corner tests and npm run verify (811 tests, zero failures or skips, 77 static assets and 9,672 formation matchups) on the combined tree.

## Matched short breaks

[Marker feeds](../../scripts/corner-breaks.mjs) · [12 characterization checks](../../tests/corner-breaks.test.mjs)

Reps 3 and 7 supply HS alignments. Seeds 0 and 27 supply the corner's speed. The QB retains the ball. Z rises at 8 yd/s through tick 30, then continues, stops, slants (6 inward, 5 upfield) or breaks out (6 outward, stopping half a yard inside the sideline). These synthetic changes isolate recognition, without modeling receiver footwork. The right-hash out reaches its boundary sooner. Inputs first diverge at 31, delivered intent at 38. Only marker position is supplied to the corner.

At ticks 48, 60 and 66, the patient technique reduces separation on all four slants versus the original offline reader, but increases it on every stop and out. At tick 48 the out opens 3.42 yd on both hashes. The stop settles at 2.24 yd by tick 60. Twelve tests passed by reproducing the tradeoff. Distance is not throwing-lane or completion evidence. Preserve the vertical and slant controls when testing a correction.

## Closing on visible breaks

[Offline technique](../../scripts/bubble-release.mjs) · [Regression comparisons](../../tests/corner-breaks.test.mjs)

Enable patient and closeBreaks together only for this comparison. A stationary pair at unchanged depth starts narrowing the inside offset toward ordinary man leverage over 21 ticks (three observation intervals) only if the two-yard cushion keeps the target at least as deep as the original alignment. Retain the existing depth. A flat outward step projects measured width over the seven-tick lag, bounded by the field, and uses a 1.5 yd cushion. No extra observation delay. Exact equality detects stops and flat breaks in these controlled tracks only. Noisy movement, rounded breaks and visibility remain unverified. These are exploratory assumptions selected on the same fixtures.

| Seed 27, separation in yards | Tick 48 | Tick 60 | Tick 66 | Tick 84 |
|---|---|---|---|---|
| Stop, both hashes, patient to revised | 2.35 → 2.31 | 2.24 → 2.03 | 2.24 → 2.03 | 2.24 → 2.03 |
| Left out | 3.42 → 3.29 | 3.09 → 2.77 | 2.78 → 2.46 | 2.34 → 1.85 |
| Right out | 3.42 → 3.29 | 2.29 → 2.21 | 1.65 → 1.92 | 2.07 → 2.03 |

Both seeds improve at ticks 48, 60 and 84. The boundary stop on the right temporarily worsens separation by about 0.26–0.27 yd at tick 66. A more aggressive one-yard downhill close was rejected because the stop-and-go could beat the corner by 1.85 yd in depth. Under the revised rule, all tested stop restarts retain positive cushion, sometimes only 0.04 yd. For restarts after ticks 40, 50 or 60, movement stays identical until the first changed sample arrives eight ticks after that threshold. All out-and-up minimum cushions improve, but some still trail by up to 0.95 yd. Slant, straight vertical, original give and pull traces and explicit holds match the patient control.

Use Practice reps 3 and 7 for alignment only. The supplied chart shows separate synthetic tracks. No actual receiving window, live improvement, legal outcome or independent grade follows from separation alone. The 03A #7 failure, iPad Safari, offline Files and measured print gates remain open.

Combined verification passed 156 focused Bubble and corner tests and npm run verify (835 tests, zero failures or skips, 77 static assets and 9,672 formation matchups).

### Boundary stop and restart

Offline only. Run `node --test tests/corner-boundary.test.mjs`. Reps 3 and 7, seeds 0 and 27, use Z at 8 yd/s breaking outward at 6 yd/s after tick 24, 30, 36 or 42. Compare abrupt turns with a six-tick velocity blend. Clip width half a yard inside the sideline. Compare against the revised close above.

1. After visible outward travel and ten consecutive delivered stationary intervals within one yard of the sideline, aim 0.35 yd inside and 1.85 yd deeper. These are synthetic drill assumptions. Immediate tightening to 1.25 yd cost about a yard on some restarts and was rejected. All 16 left-hash traces remain unchanged. All 16 right-hash gaps shrink at tick 84. The original tick 66 regression on the hard tick 30 out persists because action begins at 68.
2. Isolated strict quick-game first scan with only Z permitted, QB five yards behind center, ten other defenders parked away, no pressure or outcome rolls. Both techniques produce identical decisions at 73. At 84 the QB receives tick 78. Seed 27 projected separation falls from 0.220 to 0.120 yd and the modeled score from 0.237 to 0.225. Seed 0 stays at 0.120 yd. Lane score stays zero and both advance past Z. This probe does not run a complete progression.
3. Restart after break plus 30 ticks leaves all tracks unchanged. At plus 36, movement stays paired with the stopped route until the first changed sample arrives eight ticks later, where observable through tick 84. The tick 30 hard out loses up to 0.31 yd of minimum cushion. The shallow rounded restart still beats both techniques. Give and pull tracks on reps 3, 4, 7 and 8 and straight/cutback comparisons at 6, 8 and 9 yd/s match the revised control.

No live change, independent coaching grade or replay migration. Test longer restart horizons before considering adoption.

Verification passed 166 focused tests and npm run verify (845 tests, 77 static assets and 9,672 formation matchups).

### Three-second corner recovery

Offline follow-up at 96c5a41 and the recovery checkpoint. Run `node --test tests/corner-recovery.test.mjs`. Extend the same Z tracks to tick 180, freezing the QB and ball after 84. Restart after break plus 30, 36 or 48 ticks. Four break depths × two turns × three delays × two seeds give 48 trials per HS hash. The first 85 samples match the shorter drill exactly. Of 75 trials losing depth at some point, 37 first lost it after the old cutoff.

The optional recovery follows an observed out, including a stationary interval, then requires increasing depth with unchanged width. On each qualifying delivered step, add seven ticks of measured vertical displacement to the existing target. Preserve one yard of inside leverage within a yard of the sideline and aim 0.35 yd inside elsewhere. No movement budget or delay change. The first changed target arrives eight ticks after the restart threshold. A narrower offset on both hashes worsened two minimum margins and was rejected.

| Right corner vs Z | Worst depth deficit, yd | Ever behind | Behind at tick 180 |
|---|---|---|---|
| Left hash | 1.210 → 0.879 | 48 → 48 | 47 → 28 |
| Right hash | 0.720 → 0.597 | 27 → 26 | 1 → 0 |

No minimum margin worsened. Held outs and original give and pull controls match the previous technique. These scripted vertical steps exclude angled restarts and contact. Depth recovery does not establish continuous coverage, an actual pass result or independent football validation. Keep the experiment offline and #7 open.

Verification passed 178 focused tests and npm run verify with 857 passing tests, 77 static assets and 9,672 matchups. Physical iPad, offline Files and print checks remain open.

### Angled double moves and wide-side leverage

Offline characterization c2a4537. Same 180-tick drill, 48 trials per direction and hash. At restart Z now runs at 8 yd/s total with 2 yd/s inward or outward and the remaining velocity upfield. At half a yard from the sideline Z continues vertically. Boundary widening is excluded because the receiver already reached that buffer. The synthetic change of direction is abrupt.

The previous recovery required identical consecutive x coordinates. The angle trial remembers more than one yard of sideline space on the last outward step. After that out it accepts rising depth on delivered diagonal movement too. It retains the ordinary inside projection and uses half the extra vertical lead on inward steps, full vertical lead and a 0.35 yd inside target on widening steps. These are experimental choices. No extra reaction delay or speed. A full lateral projection on widening steps briefly put the corner outside in 11/48 trials. Removing that projection preserves inside position from restart through the finish on all 48.

| Z after out | Worst depth deficit, yd | Behind at 3 s | Largest final separation, yd |
|---|---|---|---|
| Wide, widening | 0.948 → 0.674 | 22 → 4 | 1.617 → 1.230 |
| Wide, bending inside | 1.461 → 1.323 | 48 → 48 | 1.280 → 1.137 |
| Boundary, bending inside | 0.879 unchanged | 7 unchanged | 1.102 unchanged |

Run `node --test tests/corner-angles.test.mjs`. Tracks match straight restarts until the changed step reaches the corner at restart + 8. Minimum depth margin never worsened on the tested angles. All wide inward bends still cross the corner's face temporarily despite restored inside position by the finish. Straight restarts, ordinary outs, boundary controls and original give/pull traces remain unchanged. The drill does not measure actual catches or independent football accuracy. No live or replay changes.

Verification passed 185 focused tests and npm run verify with 864 passing tests, 77 static assets and 9,672 matchups. Physical iPad, offline Files and measured printing remain open.

### Braking room on the wide out

Offline follow-up to 4df915f. Reproduce with `node --test tests/corner-braking.test.mjs`. Use the same 48 left-hash trials per branch as above. The right corner starts inside Z. Tick T is the last sample before the restart. First changed movement occurs at T+1 and reaches the corner at T+8. Outside means the corner is farther right than Z. Trailing means behind in depth, regardless of lateral separation.

1. **Timing.** First inside loss occurred at T+7 through T+17. Outward velocity did not reach zero or reverse until T+20 through T+26. Some losses therefore precede delivery. An exploratory hard inward aim after delivery increased the worst depth deficit to 1.58 yd and was discarded.
2. **Braking room.** On a delivered outward step with more than a yard to the sideline on the field side, halve the seven-tick lateral projection. This changes the aiming point only. Worst lateral overshoot drops from 1.343 to 1.039 yd. All 48 still trail in depth at tick 180.
3. **Depth.** Combine the shorter projection with a 2.5 yd depth target instead of 1.5. All branches share the same approach until the new cue arrives. The unchanged physical integrator now reverses outward velocity at T+19 through T+24. Worst overshoot is 0.897 yd. Time outside drops from 44–77 to 31–44 ticks. Worst depth deficit drops from 1.323 to 0.497 yd. Twelve trail at tick 180. All 48 still lose inside position temporarily.
4. **Controls.** At tick 180 trailing counts fall from 28 to zero on vertical restarts and four to zero on widening restarts. Widening stays inside from T. Right-hash control tracks and original give/pull samples remain identical. Ordinary wide outs pay 0.083–0.998 yd additional separation at T, mean 0.480 across 16 tracks sampled at three matched times each.
5. **QB probe.** Independent strict single-Z first scans at T+18 receive T+12 evidence. Both techniques advance past every fixed out and release on every fixed inward bend. Use the whole authored route through tick 210 to cover flight from the latest scan at 108. The prior 84-tick clamp remains implicit for 85-sample drills. The quarterback may anticipate these fixed routes. No adaptive branch, actual pass resolution, live protection or completion claim.

These synthetic controls leave physical limits, recognition, live defaults and historical film unchanged. Keep the trial offline. Next check earlier throw opportunities on ordinary outs and grade the cost against an independent coach's preferred leverage.

Verification passed 190 focused tests and npm run verify with 869 passing tests, 77 static assets and 9,672 matchups. Physical iPad, offline Files and measured printing remain open.

### Matched early reads and corner grading

Offline at db39406 and a8c8d71. Run `node scripts/corner-scans.mjs`. Compare the previous angled control, the deeper cushion and a width trial that aims 0.35 yd inside the delivered width with 2.15 yd of depth and no lateral projection. The width trial is a synthetic alternative, not a calibrated setting. Only observed outward steps with room on the field side can change it. All approaches retain the same 7-tick movement observation delay. The fixed out and matched double moves share a track through restart + 7. Controls preserve boundary and give/pull tracks.

Each ordinary out receives 55 fresh no-pressure strict Z scans, break + 6 through + 60 inclusive. Each uses six-tick-old evidence. Readiness is artificially set to each probe time to locate windows. The 55 probes do not constitute 55 plays or an ordinary progression. Added and removed count matched release changes versus the angled control. The gap is mean separation on the ordinary out at comparison points. Behind counts inside bends still trailing in depth at 3 s. Worst deficit includes temporary losses.

| Grid and technique | Released | Added / removed | Gap yd | Behind | Worst deficit yd | Most ticks outside |
|---|---:|---:|---:|---:|---:|---:|
| Original control | 325/880 | 0 / 0 | 2.544 | 48/48 | 1.323 | 77 |
| Deeper cushion | 325/880 | 4 / 4 | 3.023 | 12/48 | 0.497 | 44 |
| Track width | 321/880 | 0 / 4 | 2.882 | 11/48 | 0.650 | 41 |
| Additional control | 767/1980 | 0 / 0 | 2.560 | 108/108 | 1.511 | 96 |
| Deeper cushion | 783/1980 | 25 / 9 | 3.031 | 44/108 | 0.650 | 46 |
| Track width | 768/1980 | 10 / 9 | 2.887 | 43/108 | 0.728 | 41 |

Original grid as above. Additional grid uses seeds 3, 9, 17, 42, 73, 99, cuts at 27/33/39, turn blends of 3/9 ticks and restarts after 27/39/45 ticks. The width trial reduces the ordinary out cost relative to the deeper cushion but increases the maximum depth deficit on both grids. Neither is a clear winner.

#### Staff review

Generate with `node scripts/review-corner.mjs > Corner-review.html`. Only synthetic coordinates are embedded. Practice rep 3 supplies alignment. The comparison is independent of live film and does not require team data. Distribute without the answer key for an unaided grade. Ask reviewers to note their coverage priority, select A/B/either/neither before revealing, then save the local JSON. Choices made after reveal are marked. The six curated examples include opposite QB choices on two outs, two inward bends, a vertical restart and a widening restart. These are teaching examples and not a random sample.

The browser exercise `python tests/browser/corner-review.py` loaded generated content in Chromium at 1280×850, 1024×768 and 390×844. Touch navigation, play/pause, stepping, turn and delivery markers, grading, note retention and JSON download passed. Managed browser policy blocked direct file navigation. No physical iPad, Safari Files, measured print or independent coaching validation.

Checkpoint verification passed 195 focused tests, 874 full tests, 77 static assets and 9,672 standard formation matchups.

#### Scheduled first reads and seventh rep

The early probes above locate potential windows. They cannot by themselves establish that a QB was permitted to read Z that early. The seven-rep revision adds quick and balanced first-read buttons after reveal. Rep 7 uses the wide-side hard out at tick 40, seed zero. At tick 68 the quick QB releases against tracked width but passes over Z against the deeper cushion. The balanced first scan at 81 passes over Z against both. Reps 1 and 3 have opposite single-probe outcomes, but those splits disappear on the scheduled reads.

Reproduce with `node --test tests/corner-cadence.test.mjs`. First compare against full Stick versus Cover 3, strict delivered QB v8, first and ten at own 30, Z explicitly first, both HS hashes and all eight seeds. Quick first reads occurred at ticks 64–72 and balanced at 73–89. The separate isolated drill builds its own Z-only read plan with the stock Stick readiness, seeded thresholds, scan clock and delivered geometry. Capture every tick from zero and run decisions from tick one. Assert the evaluation tick equals the full simulation's first normal Z read. No full-play decision, assignment, or opponent path enters the drill.

- All three techniques agreed on the 208 matched combinations of 52 out routes, two hashes and two responses. Seven quick left-hash releases per technique, no other releases. These are repeated controls, not pass rates.
- A separate sensitivity sweep on the left hash checks all break ticks 24–60 inclusive, turns of 0 or 6 ticks, seeds 0 and 27, and two responses. Of 296 comparisons, three split. At cut 40, hard turn, seed 0, quick tick 68 only the deeper cushion prevents the throw. At cut 44, hard turn, seed 27, quick tick 72 and cut 52, rounded turn, seed 0, balanced tick 81 both trials prevent the control throw. This sweep overlaps the original grid.
- These are fixed synthetic routes under an isolated single read. Quick and balanced change both readiness and threshold. The launch point stays fixed, other defenders are outside the lane, and no claim is made about protection, sacks, progressive alternatives or catch outcomes. Keep both techniques offline. Validate against more than one leverage rule and obtain independent grades before any production proposal.

The latest browser run passed all seven reps at the three Chromium widths above, including jumping to the scheduled read and retaining a post-reveal change separately in the downloaded grade data. No external grading or physical-device testing occurred.

### Full-team lane and assignment control

[Practice import](../examples/corner-lane-review.json) · [walkthrough](../../README.md#read-the-lane-with-mike). The eight existing-engine reps use Gun Doubles Stick, HS own 30, first-and-10, quick Z first, seed zero, coverage 18, run fits 11, blocking 8 and observed strict QB v8. They do not enable the offline corner trials. Z runs to five yards of depth and breaks five yards out or stops half a yard inside the sideline if closer. The bend adds an inside landmark three yards back toward the ball at 17 yards of depth. These are visibly different widths on opposite hashes.

| Rep | Assignment and read |
|---|---|
| 1 / 5 | Cover 1, left / right. The fixed out ends with tight estimated separation. Advance. |
| 2 / 6 | Cover 1, out and bend. MIKE remains on Y and RCB on Z at the observation. Left releases. Right advances because MIKE obstructs the lane despite projected receiver separation. |
| 3 / 7 | Double A. MIKE rushes and SS plays the right half. The first Z read releases. |
| 4 / 8 | Cover 0. MIKE rushes and SS takes Y. The first Z read releases. |

The other pressure calls change multiple jobs. For a controlled comparison, `tests/corner-lane.test.mjs` changes only MIKE's path on rep 6 to a point four yards left of his alignment at depth 4. With both seeds, every other player position and the ball match through the frame before evaluation. At seed 0 the cue at 62 is used at 68. Seed 27 uses tick 66 at 72. The lane score drops from 0.892 / 0.847 to zero with identical launch, Z observation, intended target, flight time and modeled separation. The QB throws instead of advancing. This shows a lane effect only. It neither proves a correct defense nor diagnoses the earlier Bunch screenshot.

The pinned script survived import, serialization and staff film comparison. The Chromium Practice navigation regression passed 1440×900, 1024×768 and 390×844, including staging the sixth rep without autoplay, running it and finding the MIKE obstruction in Film. A physical iPad, offline Files and actual-size printing remain unverified. The live early Bubble split stays open.

The combined verification log records 883 passing tests, zero failures or skips, 77 static assets and 9,672 formation matchups. The final six-test lane suite also passed separately, including the subsequently added MIKE-only control.

### Safety arrival without a handoff

[Six pinned examples](../examples/corner-safety-review.json) · [coach walkthrough](../../README.md#can-the-safety-get-there) · `node --test tests/corner-safety.test.mjs`. These use the existing engine and the same Double A setup as the bend in the lane comparison, with a manually drawn strong safety path on four reps. The corner does not receive a new release rule.

| Rep | HS hash | SS intervention | SS to projected catch point at tick 62, yd | First Z read at tick 68 |
|---|---|---|---:|---|
| 1 | Left | Stock | 16.48 | Throw |
| 2 | Left | Path to (23, 14) | 14.35 | Throw |
| 3 | Left | Same path, fixed start at (21, 13) | 1.85 | Advance |
| 4 | Right | Stock | 8.26 | Throw |
| 5 | Right | Path to (23, 14) | 1.14 | Advance |
| 6 | Right | Path to (12, 14) | 10.98 | Throw |

Distances use the seed-zero safety position at the observation tick and the predicted catch point from the recorded first read. They are diagnostic measurements, distinct from the QB's projected separation, which accounts for movement. Do not interpret them as universal thresholds. The safety's starting width changes with the hash. Rep 3 deliberately changes that width to isolate the approach from rep 2. This does not establish whether other threats remain covered by the altered alignment.

Across seeds 0 and 27 all offense and right-corner positions match the respective stock control through the frame before the read. RCB remains on Z at the delivered sample. The launch and target match within each hash and seed. In reps 3 and 5 the estimated gap is 0.12 yards and the QB advances. Other reps reach the model's eight-yard ceiling. Lane score remains zero. The first normal read at seed 27 is tick 72 on evidence from 66. Replaying after Practice serialization preserves the staff film capture. These tests establish software behavior only.

Chromium imported the script, staged reps without autoplay and displayed the expected first-read window in Film on rep 3 at 1024×768, rep 5 at 390×844 and rep 2 at 1440×900. No physical hardware validation, automatic safety communication, production technique change or fix to the separate live Bubble failure is implied.

### Late safety arrival

[Two-rep script](../examples/late-safety-review.json). The two left-hash Double A setups are identical except for the strong safety's fixed starting x coordinate (0 versus 5 yd). Both have the same drawn path toward (23,14). These cases were deliberately selected from a seed sweep because a completion becomes an interception. They do not measure frequencies or establish optimal alignment.

The seed-99 QB releases to Z on tick 68 in both examples. SS is 12.99 / 8.02 yd from the actual throw endpoint at release and 2.52 / 0 yd at the first frame at or after arrival (tick 146). Unlike the six-rep comparison, these distances use the actual pass endpoint including placement, not the pre-release estimate. The model permits an interception at the ball. A later arrival cannot undo the committed decision.

The paired test at seeds 55, 81 and 99 checks identical release and end times, launch, endpoint, catch and turnover rolls and every in-flight ball coordinate before arrival. The first read's estimated separation can differ. Only the actual throw and its outcome inputs listed above are held equal. Chromium at 1024×768 imported both pins, staged B without autoplay, ran it and showed the tick-62 evidence in Film. Physical-device and independent football validation remain outstanding.

Verification for the safety checkpoint passed npm run verify (889 tests, zero skipped or failed, 77 static assets, 9,672 formation matchups). The four late-safety tests added during that run passed separately.

### Corner release and contact timing

[Eight playable stock reps](../examples/corner-contact-review.json) · [coach walkthrough](../../README.md#corner-support-through-contact). Run `node scripts/corner-contact.mjs` for the joined timeline and `node --test tests/corner-contact.test.mjs` for controlled checks. HS own 30, first-and-10, seed 27, coverage 18, run fits 11, blocking 8 and play 6. Both hashes. Cover 1 except the Overload pulls.

Keep two timelines distinct. The existing offline reader gets visible Z, QB, RB and ball positions, previous corner position and the corner's own assignment. It needs two consecutive advancing possessions beyond the line with seven ticks of delivery delay. The possession test is intentionally conservative. The stock engine does not use this reader. After each decision the diagnostic joins the current frame's actual block links by player ID. Missing block data stays unknown. “Free” means the first observed pursuit intent with no recorded block, not a successful shed, tackle, actual live release or simulated alternative path.

| Rep | Recorded interaction, ticks | Offline pursue | First clear pursuit frame |
|---|---|---:|---:|
| 1 Bubble give left | Z engages 36, clear 89 | 81 | 89 |
| 2 Bubble give right | Z engages 36, clear 83 | 80 | 83 |
| 3–4 Bubble pull | Z engages 36, clear 89 | None | None |
| 5 Read Bubble left | Z engages 36, clear 89 | 91 | 91 |
| 6 Read Bubble right | Z engages 36, clear 83 | 89 | 89 |
| 7 Buck Sweep left | Z engages 41, clear 98 | None | None |
| 8 Buck Sweep right | Z engages 36, clear 97, LG engages 135 through end | 138 | None |

On pulls “none” refers only to pursuit of RB. Pass break and catch are outside the reader. A hold instruction suppresses release. Removing contact evidence preserves the decision but prevents a free claim. Removing ball evidence prevents the read. Recorded markers never feed back into simulation. The actual-speed column on each transition is the stock frame displacement in yd/s, not the hypothetical corner's velocity.

At tick 152 of rep 8 the guard is between the corner and runner laterally. Their 1.056 yd gap is inside the ordinary 1.06 yd finish radius. The actual contact routine rejects the blocked attempt because the runner is on the opposite side of the guard. Removing only the engagement at that fixed geometry passes the unblocked finish check. It does not predict a new play without LG. A separate open-shoulder fixture verifies that an engaged corner can still make an arm tackle with a qualifying roll. The actual rep ends with FS making the stop at tick 158.

Chromium imported the eight pins, staged rep 8 without autoplay and jumped from the Film pickup event to 2.25 s at 1440×900, 1024×768 and 390×844. This remains a post-film diagnostic. The live Bubble first-step failure and independent coach, physical iPad, offline Files and measured-print gates remain open.

#### Earlier backfield observation

The optional watchBack diagnostic compares two successive samples delivered seven ticks late. In each, the ball is within 0.25 yd of RB and RB is at least 1.5 yd from QB. Both markers must advance upfield. These experimental distances do not establish possession. Unlike pursuit, attention can begin behind the line. It never changes the corner's job.

First watch ticks for reps 1–8 were 53, 53, absent, absent, 49, 49, 44 and 44. Against Cover 1 on both HS hashes with seeds 0 and 27, RB Draw registered at 62. QB Draw, Boot, Yankee, PA Leak, Split Flow Boot and incomplete screen examples stayed quiet. Completed RB and Middle Screen samples first qualified at or after the catch.

In tests/corner-watch.test.mjs a misleading overlap at ticks 19–21 triggered attention at 27–28 while Z stayed assigned. Removing the ball at 20 suppressed both alerts. Compare the full trace with tracing disabled to check that the extra evidence changes no decision. Next test cancellation when the apparent backfield action reverses.

Combined verification passed with 910 tests (zero failed or skipped), 77 static assets and 9,672 formation matchups via `npm run verify`.

#### Counter and screen reassessment

Run `node scripts/corner-contact.mjs --reset` for the six [practice pins](../examples/corner-reset-review.json). Stock Cover 1, first and ten at own 30, HS hashes, seed 27. The proposed attention trace is independent of the stock film. Each row starts with incomplete history. The first complete pair arrives at tick 8. A reset means two available samples do not support watching the back. Close means either sample has RB inside the existing 1.5 yd QB separation limit. Unknown means missing coordinates. Neither ambiguous state proves a fake. Released ends reassessment under the existing pursuit rule. Contact is joined afterward.

| Pins | Observed evidence | Offline decision at 60 Hz |
|---|---|---|
| 1–2 Counter Right | Ball stays with RB through sample 44 near QB | Watch 43, close 51, watch again 72. Keep Z both sides. Only right hash shows Y engaging RCB at 76. |
| 3–4 RB screen | Left incomplete, right arrival tick 104 | No left watch. Right watch 112, pursue 141. |
| 5–6 Middle screen | Arrival 89 on both hashes | Watch 97, pursue 109 left and 108 right. |

The same six calls at seed 0 check variation. On the right RB screen, sample 91 already meets the proximity criterion before arrival at 92. The pair completes at 92 and arrives at 99. This is positional evidence only. Requiring both samples after arrival would incorrectly describe this read and consulting the actual catch would leak world information.

The controlled rep 2 comparison replaces only ball sample 38 with missing or separated evidence. The delivered prefix stays identical through 44. Unknown versus reset appears at 45 and both recover at 47 with two fresh samples. Neither changes assignment or contact. No new reaction delay or live behavior. Next compare a near-target incompletion to a catch with matching approach samples to measure false attention.

Verification passed with 923 tests and 9,672 matchups. Chromium imported and staged all six pins and played the final rep at 390, 1024 and 1440 px. Physical iPad, offline Files, measured printing and independent grades remain open.
