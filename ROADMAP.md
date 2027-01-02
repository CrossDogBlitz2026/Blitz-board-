# Development roadmap

## Sequence and release gates

This is Blitz Board’s product and engineering roadmap. The initial buyer is a high school 11-on-11 staff. The weekly workflow should take a coordinator from an opponent look to an explained matchup, a teaching replay and a practice install. Blitz Board complements film platforms such as Hudl. See the documented alternatives and the work to test with coaches. [Competitive review](docs/COMMERCIAL_PLAN.md#published-alternatives)

| Order | Work | Dependency |
| --- | --- | --- |
| Priority 0 | Validate the current practice-period staff pack and prepare the integrated build for review. | Real iPad Safari, an offline handoff and a measured paper insert. |
| Priority 1 | Improve football accuracy, assignment reads and timing in small, tested slices. | Stable seeded fixtures and independent coach review. |
| Priority 2 | Build out Scheme Lab, Analyze Play and coach workflow improvements. | Existing simulation contracts, repeatable scenarios and tested touch and print behavior. |
| Priority 3 | Plan team storage, collaboration and Player Academy. | Validated records and pilot demand, then approved identity, school-data and access rules. |
| Future | Expand acquisition and paid operations. | Sustained coaching use, reliability and explicit approval for paid services and billing. |

Complete one slice at a time in the existing repo. Keep the app runnable, preserve saved IDs and historic replay and backup formats, and use a version gate for changes to recorded behavior. At each checkpoint record the commit, tests, outstanding validation, remote status and the next task. [Project instructions](AGENTS.md) · [Architecture](docs/ARCHITECTURE.md)

## Status at the staff-pack checkpoint

The coaching build at `f9886de` passed `npm run verify` with 68 static assets, 136 tests and 9,360 formation matchups. That establishes repeatable software results for the exercised cases. Independent coaches still need to evaluate on-field responsibilities and timing.

| Work | Status | Evidence or open check |
| --- | --- | --- |
| Stock Trips and Bunch exchanges and historical replay compatibility | **Completed and tested** | Both HS hashes, correct and unavailable help, saved v26/v27 film, and independent coverage/play versions. [Coverage matrix](docs/TRIPS_BUNCH_COVERAGE.md) |
| Practice imports, weekly script copies, Game Plan repair and workspace backup v2 | **Completed and tested** | CSV, .xlsx, text PDF and on-device OCR for photos and scanned PDFs. Preserved cues and QB codes, validated source row review, linked looks, exact retained film, and restore rollback cases. |
| Practice-period staff pack | **Implemented, awaiting manual validation** | Preview, selected-rep numbers, call sheets, wristbands, export and replay passed Chromium and Linux WebKit checks. Physical iPad Safari, including reopening the saved HTML offline from Files, and actual-size paper measurement are pending. |
| Broader football reads, blocking and run fits | **Partially implemented** | Stock Empty and motion, slide protection, match coverage, combos, run-fit overlays, QB reads and a live bubble RPO already work in documented cases. The next work is in milestones 1–3. |
| Scheme Lab and Analyze Play | **Planned** | Game Plan comparisons, Run Lab and Film are working foundations. The dedicated workflows are specified below. |
| Physical Pencil behavior, device latency and independent competition and accuracy claims | **Unverified** | Record them in hardware checks, timed coach trials and independently graded football scenarios. |
| Shared school or player data and commercial rollout | **Blocked** | Team authorization, data policy, recovery and portability, school approval and repeated pilot use are required. |

## Priority 0. Validate and review the staff-pack build

The combined branch `codex/practice-period-packs` includes all completed coaching branches through `f9886de`. The original coverage commit `055f079` is an ancestor through integration commit `6c2c246`. Draft PR #1 compares that coverage-only change to `blitz-board-v27` at `4783c96`. GitHub has a dedicated backup branch for the full coaching build. [Combined branch](https://github.com/CrossDogBlitz2026/Blitz-board-/tree/codex/practice-period-packs) · [Coverage draft PR #1](https://github.com/CrossDogBlitz2026/Blitz-board-/pull/1)

1. Finish the iPad and printer checks on the existing staff pack. Record Safari version, portrait and landscape navigation, whether the already-loaded packet plays offline, whether the saved file reopens offline, and the dimensions of the printed insert. [Walkthrough and fixture](docs/STAFF_PACK_VALIDATION.md)
2. Keep the integration branch and coverage draft as reviewable checkpoints. Apply any validated corrections on the combined branch. Use `npm run verify` and compare the saved-play, replay and workspace backups before proposing an integration.
3. Refresh `blitz-board-v27` before the integration review. If it advances, reconcile it with the combined branch in a separate worktree and rerun automated and affected manual checks. Present one combined change against the current base, with PR #1 as coverage history. Merge after compatibility and release checks pass and the owner approves the integration.

The owner deferred the hands-on checks and asked to continue development. Coach review preparation can proceed while the device and paper results are pending for release.

## 1. Football simulation accuracy

**Football intelligence master audit** · [Requirements and case evidence](docs/football-intelligence/MASTER-AUDIT.md). Keep Priority 0 open. Recover missing 01A and 01B handoffs in parallel. [MIKE comparison](docs/football-intelligence/BB-FI-03A.md#mike-first-step-comparison) reproduced premature fit selection at tick 1 and scripted Boot reaction at tick 10. [Shared shadow read](docs/football-intelligence/BB-FI-03A.md#shared-hook-shadow-read) now keeps both matched prefixes equal. Live behavior remains unchanged. [Sustained pass-set comparison](docs/football-intelligence/BB-FI-03A.md#pass-set-comparison) passed in shadow against a matched draw. [Visible QB keeper comparison](docs/football-intelligence/BB-FI-03A.md#qb-keeper-comparison) now distinguishes QB Draw from Boot and pocket drift in shadow. [Matched Counter and fake](docs/football-intelligence/BB-FI-03A.md#counter-and-counter-play-action) and unstable pull controls now pass in shadow. [Green-dog release drill](docs/football-intelligence/BB-FI-06A.md#green-dog-release-after-commitment) isolated an immediate flag-based peel and reversal after forced release. [Visible recovery](docs/football-intelligence/BB-FI-06A.md#visible-green-dog-recovery) now compares flat release, continued protection and renewed contact with bounded braking. [Second pickup drill](docs/football-intelligence/BB-FI-06A.md#second-pickup-versus-flat-release) now separates matched slides and flat releases in shadow. [Tight end pickup](docs/football-intelligence/BB-FI-03A.md#chip-or-stay-in) held through both chip lengths and stay-in protection on both hashes (03A #18). [Delayed screen](docs/football-intelligence/BB-FI-03A.md#delayed-screen) matched the dropback until visible movement in Cover 1 (03A #6). [Bubble first step](docs/football-intelligence/BB-FI-03A.md#bubble-first-step) reproduced an early secondary split on both hashes (03A #7). [Free safety shadow](docs/football-intelligence/BB-FI-03A.md#bubble-post-shadow) keeps matched reads equal until visible back separation. [Delayed fake and two seams](docs/football-intelligence/BB-FI-03A.md#delayed-fake-and-two-seams) passed offline. [Support reach](docs/football-intelligence/BB-FI-03A.md#support-reach) leaves a right-hash gap even with the earlier read. [Outside support](docs/football-intelligence/BB-FI-03A.md#outside-support) isolates the right corner as the only outside candidate in range at 8 yd/s on rep 7. [Corner angle](docs/football-intelligence/BB-FI-03A.md#corner-angle) improves straight pursuit offline but misses fast cuts. [Tracking Z from the snap](docs/football-intelligence/BB-FI-03A.md#corner-release) removes the apparent fast-run gains. [Controlled comparisons](docs/football-intelligence/BB-FI-03A.md#corner-controls) isolate position as the largest fast-run factor. [Patient inside technique](docs/football-intelligence/BB-FI-03A.md#patient-inside-technique) protects the straight vertical offline. [Matched short routes](docs/football-intelligence/BB-FI-03A.md#matched-short-breaks) expose a stop and out tradeoff. [Revised close](docs/football-intelligence/BB-FI-03A.md#closing-on-visible-breaks) improves both offline but leaves a transient right-boundary gap. [Boundary trials](docs/football-intelligence/BB-FI-03A.md#boundary-stop-and-restart) reduce late separation without changing the isolated QB choice. [Three-second recovery](docs/football-intelligence/BB-FI-03A.md#three-second-corner-recovery) still trails on 28 wide-side finishes. [Angled trials](docs/football-intelligence/BB-FI-03A.md#angled-double-moves-and-wide-side-leverage) improve widening releases. [Braking room](docs/football-intelligence/BB-FI-03A.md#braking-room-on-the-wide-out) improves recovery but widens ordinary outs. [Early windows and grading film](docs/football-intelligence/BB-FI-03A.md#matched-early-reads-and-corner-grading) expose opposite release changes. [Scheduled first reads](docs/football-intelligence/BB-FI-03A.md#scheduled-first-reads-and-seventh-rep) expose three sensitive break timings. [Eight full-team reps](README.md#read-the-lane-with-mike) distinguish MIKE’s assignment from lane obstruction. [Safety arrival controls](README.md#can-the-safety-get-there) preserve the corner lock while the QB window changes. [Late help](README.md#same-throw-different-finish) can change the catch without changing the released pass. Collect independent grades before selecting a technique. [Contact timing](docs/football-intelligence/BB-FI-03A.md#corner-release-and-contact-timing) separates visible possession from the first clear pursuit step. [Earlier backfield evidence](docs/football-intelligence/BB-FI-03A.md#earlier-backfield-observation) can also flag a fake. [Counter and screen comparisons](README.md#keep-z-through-misdirection) distinguish lost evidence from separation. Next compare matched screen arrivals on a catch and a miss. Preserve stock pickup closure. Grade fit timing and contact before enabling movement. Keep experimental defaults unchanged pending cost checks and independent grading.

**Priority 1 · Partially implemented.** Build a coach-reviewed catalog for representative high school fronts, coverages, runs and game situations. Keep field geometry and rules explicit. HS and NFL hashes exist. Broader college and high school rules belong in separate tested profiles. Add timing distributions from licensed or coach-provided examples when available.

- Start with Trips and Bunch exchanges, Empty and motion, pressure pickup, RPO conflicts and puller/run-fit timing. For each fixture record the formation, ball spot and situation, hash, called jobs, permitted keys, expected observable decision, time window and a negative control. Mirror field-sensitive cases and cover either end zone where relevant.
- Have two independent coaches review an initial set of at least 24 plays. Keep evaluation examples separate from tuning cases. Record disagreements, call variants, observable assignment or timing misses and the sample size.
- Add deterministic regression tests whenever a football fix changes a reproduced case. Compare saved version playback and report modeled rates alongside their inputs and uncertainty. Coach agreement and timing review are evidence about football accuracy. Green tests are evidence about the specified software behavior. [Engine rules](FOOTBALL_ENGINE.md) · [Known issues](KNOWN_ISSUES.md)

BB-FI-07A · **Read-only pilot software-tested against the complete handoff.** Tools → Formation reports outside-in spacing, backfield, separate strength keys, actual coverage checks, TE surfaces, gap landmarks and sampled defensive adjustments. Eight new pins supplement the original eight. No planner, replay version or save format changed. Next, have an independent coordinator grade tied splits, Empty checks, wings and motion on both HS hashes. Keep physical iPad, offline and print gates open. [Engineering record and 36 scenarios](docs/football-intelligence/BB-FI-07A.md) · [Coach walkthrough](README.md#inspect-a-formation)

## 2. Offensive and defensive assignment intelligence

**Priority 1 · Partially implemented.** Extend existing reads in small slices. Trips Poach, Rip/Liz, Bunch Box and the called Palms/Special exchanges have fixtures now. Stock Inside Zone Bubble has a live apex key during the mesh.

Coverage v7 addresses the coach-reported wide Box lock and preserves stock Bunch splits on both high school hashes. The six-rep review covers the short and wide sides plus the helper lock controls. Independent coach grades remain pending. [Bunch review](docs/TRIPS_BUNCH_COVERAGE.md#review-the-bunch-box-correction)

Coverage v8 keeps stock Empty and Empty Bunch distinct on both high school hashes. Tested Box and Special alignment after a set, including travel limits, holds, live motion and fixed assignments. The four-rep review is ready for independent coach grading. [Empty motion review](docs/TRIPS_BUNCH_COVERAGE.md#review-empty-motion)

Coverage v9 handles two live verticals in Trips Poach when No. 3 breaks out and wheels. Tested late recognition, a plain out, the overlap while the helper closes and the control with a separate man lock on both high school hashes. Independent coach timing grades are pending. [Late wheel review](docs/TRIPS_BUNCH_COVERAGE.md#review-the-late-wheel)

Coverage v10 corrects the early Rip/Liz hook exchange in Empty Mesh on both high school hashes. Tested reachable, distant, blocked and occupied helpers. The four-rep review pairs a closer hook landmark with stock spacing. Independent coach grades are pending. [Hook handoff review](docs/TRIPS_BUNCH_COVERAGE.md#review-the-hook-handoff)

Coverage v11 lines up Cover 0 man defenders on their targets and preserves their motion alignment through the 3–4 front reset. Tested all four installed Cover 0 calls against Empty on both high school hashes, with a Cover 1 post comparison and fixed, drawn, press and hold controls. Independent coach grades are pending. [Cover 0 review](docs/TRIPS_BUNCH_COVERAGE.md#review-cover-0)

Coverage v12 recognizes a late out-and-up against Palms and keeps the safety's help on the wheel until the trap corner is in position. Tested both high school hashes, the plain out, a called corner lock and a blocked corner. Six archived coverage v11 replays keep their original film. Independent coach grades are pending. [Palms review](docs/TRIPS_BUNCH_COVERAGE.md#review-the-palms-out-and-up)

Coverage v13 keeps the Trips Special safety over No. 2 with help on the late No. 3 wheel until the nickel is in position. Tested both high school hashes, the flat and straight vertical releases, an explicit nickel lock and a late or blocked helper. Eight archived coverage v12 replays keep their original film. Independent coach grades are pending. [Trips Special review](docs/TRIPS_BUNCH_COVERAGE.md#review-the-trips-special-out-and-up)

Coverage v14 keeps the Rip/Liz post over the late No. 3 wheel until the seam defender can hold depth. The post stays over No. 2 while the hook is still closing, and film shows both responsibilities during the overlap. Tested both high school hashes, the flat out, slower and blocked help, and an explicit lock. Eight archived coverage v13 replays keep their original film. Independent coach grades are pending. [Rip/Liz wheel review](docs/TRIPS_BUNCH_COVERAGE.md#review-the-ripliz-out-and-up)

Coverage v15 keeps ends and stand-up outside linebackers with the tight end through a chip and release when a saved rush path remains. Tested the chip and immediate release in both fronts on both high school hashes. Deliberately drawn man steps and called rushes retain their behavior. Eight archived coverage v14 replays keep their original film. Independent coach grades are pending. [Edge man review](README.md#review-edge-man-coverage-on-a-tight-end)

Coverage v16 keeps the 3–4 stand-up outside linebacker on a checking back until the back holds his block and the call permits a green dog. Tested a late pickup, an outlet release, plain man coverage and a called stay-in on both high school hashes. Eight archived coverage v15 replays keep their original film. Independent coach grades are pending. [Green-dog review](README.md#review-green-dog-after-check-release)

Coverage v17 · BB-FI-03A. Ordinary man leverage now follows the same delayed movement history through a stay-in or release. Tested on both HS hashes, including two archived v16 films, delayed and missing cues, route changes, observer order, diagnostic parity and staff export. Independent football validation is pending. The wider run/pass, ball-flight and teammate-information questions are open. [Audit and test register](docs/football-intelligence/BB-FI-03A.md)

Coverage v18 · BB-FI-06A. Tested the Rip/Liz hook exchange on both high school hashes. A coach can compare help in range, too deep or occupied. Tied threats now resolve consistently, a disabled check cannot receive a handoff and Film shows repeat transfers. Coverage v17 and earlier pins keep their previous behavior. Independent coordinator grades and the physical device gates are outstanding. Next, grade the carry limit and leverage in the six clips before expanding exchange rules. [Verification record](docs/football-intelligence/BB-FI-06A.md) · [Coach walkthrough](README.md#review-ripliz-hook-exchanges)

BB-FI-05A · Tested optional coverage v19 pins with synthetic defender identities and independent ordinary-man movement budgets and observation delays. Coverage v18 stays the default. No student rosters, measurement mapping or fatigue effects. Next, grade the six clips with a high school coach before adding traits. The physical iPad, offline Files and measured print gates remain open. [Verification record](docs/football-intelligence/BB-FI-05A.md) · [Coach walkthrough](README.md#compare-mike-on-y)

Play v3 checks the throwing lane on hot reads and links the triggering rusher in Film. Verified both high school hashes against Cover 0 and Cross Dog, including a seed-matched protection change and play v2 replay compatibility. Independent coach grades are pending. [QB hot answer review](README.md#review-qb-hot-answers)

Play v4 distinguishes a third-down conversion opportunity from a short outlet. Tested both high school hashes with paired distances, late pressure and a clean-pocket progression control. Saved play v3 third-down film keeps its original decisions. Independent coach grades are pending. [Third-down review](README.md#review-third-down-decisions)

Play v5 adds Zone Read Bubble in both Gun Trips alignments and fixes the bubble ball flight. Tested give, keep, throw, a held edge with a crashing apex, and a covered bubble. The scout card names both keys and batch review counts the three decisions separately. Independent coach grades are pending. [Zone Read Bubble review](README.md#review-the-zone-read-bubble)

Play v6 adds Inside Zone Glance in both Gun Trips alignments. Six seed-matched reps test a downhill fit, a drop and a tight corner on both high school hashes. The O-line view and scout card name the unblocked linebacker. Film marks the read at the mesh. Tests cover a late closure, drawn climbs, B-gap overrides and six archived play v5 bubble replays. Independent coach grades are pending. [Glance review](README.md#review-inside-zone-glance)

- Next, check half-slide protection against a late edge overload during live motion on both high school hashes. Compare the same look with five protectors and with a scanning back. Track the unblocked threat, who takes him and when the QB needs a hot answer.
- Cover defensive ends and linebackers assigned to backs and tight ends through release, check-release, stay-in, chip and explicit green dog. Exercise manual locks, fixed alignments and authored run-role overrides throughout.
- Define versioned coaching rules with trigger, responsibility and override semantics. Let staffs map their own terms to stable roles and calls. Keep coach labels portable and preserve the rule revision used by a saved replay.

BB-FI-26A · Software-tested defensive edge profiles. The Run fits preview installs a named Box, Spill or Scrape revision, shows projected changes and preserves individual jobs. Saved plays and pins carry the effective choice. Staff terminology for other systems and conditional rules remain planned. Independent coaching review and the existing physical release gates remain open. Next, have a coordinator compare the six reps and flag any misleading assignment or leverage explanation before extending the settings. [Verification record](docs/football-intelligence/BB-FI-26A.md) · [Coach walkthrough](README.md#compare-run-edge-profiles)

BB-FI-09A · **Software-tested, opt-in play v9.** H can settle on one Gun Doubles Mesh install. The strict QB requires independently delivered movement. A [paired test](docs/football-intelligence/BB-FI-09A.md#recheck-after-the-qb-pressure-follow-up) confirms a missing braking sample delays recognition by three ticks in the controlled example. [Six comparisons](README.md#review-the-mesh-crossing-window) · [Verification and deferred contact work](docs/football-intelligence/BB-FI-09A.md). Next, have a coordinator review the two hash looks, braking landmark and early third read before widening the rule. Retain the 08A pressure review and physical release gates.

BB-FI-08A follow-up at `131be62` · Added a paired observation test using Drive against Double A. Losing the RE track keeps pressure unknown through the recorded sack. A live sack before any perceived warning remains unverified. [Recheck](docs/football-intelligence/BB-FI-08A.md#recheck-after-the-mesh-pilot)

BB-FI-08A · **Software-tested, opt-in play v8.** Six pins compare strict and delayed QB reads, a safety rotation, an obstructed lane, a sack and an unsuccessful throw. v6 remains default, v7 remains reproducible. The full 07A record is verified in the starting checkpoint. Next, have a coordinator review possible false pressure from engaged rushers and the RB hot look before authorizing any contact-visibility rule. Physical iPad, offline Files and measured printing gates remain open. [Evidence](docs/football-intelligence/BB-FI-08A.md) · [Coach walkthrough](README.md#review-qb-vision)

BB-FI-04A · Experimental play v7. Six pinned reps compare hybrid and strict progression, a covered primary, an authorized hot and conversion timing. Software checks cover both HS hashes and preserved film. Hybrid v6 stays the default. The next recommended check is an independent coordinator review of the QB order, RB authorization and conversion judgments before expanding policy support. Keep the physical iPad, offline handoff and print gates open. [Engineering record](docs/football-intelligence/BB-FI-04A.md) · [Coach walkthrough](README.md#compare-hybrid-and-strict-qb-reads)

## 3. Blocking, protection and run-fit mechanics

**Priority 1 · Partially implemented.** Build on front-aware protection, half-slide and full-slide calls, combo blocks, puller timing and run-fit cues. Improve pressure recognition after motion and late overloads, 5/6/7-man pickups, slide handoffs and second-level assignments.

Blocking v2 handles a delayed rush after a set shift when an attached helper can take over. Tested both high school hashes with matched five-man, six-man and single-block controls. Film shows the handoff, pickup and free-rusher cue. Independent coach grades are pending. [Delayed pressure review](README.md#review-delayed-pressure-pickups)

Blocking v3 gives the full-slide back the backside edge and a chance to help across once the backside clears. Tested the late edge, the inside pressure with a live edge, a matched coverage drop and drawn sets. Film marks the scan and pickup on both high school hashes. Independent coach grades are pending. [Full-slide review](README.md#review-full-slide-protection)

Blocking v4 keeps a Duo double together until one blocker can keep the down lineman and the other can reach the assigned linebacker from his side. Tested Even Over, Odd and Tite on both high school hashes, including a cross-face linebacker, a called hold and four archived blocking v3 replays. Film marks the release and the contact. Independent coach grades are pending. [Duo review](README.md#review-duo-double-teams)

Blocking v5 checks the actual kick-out and wrap positions on Counter. Tested a clear lane, a stalled wrap, and a kick-out that reaches the lane after contact on both high school hashes. Also tested nearby contact, the full-pace override, a called standard block, and four archived blocking v4 replays. Run review shows when the back moves on and whether he beats the wrap to the line. Independent coach grades are pending. [Counter review](README.md#review-counter-timing)

Run-fit v5 lets an available alley defender replace force after a Counter spill. Tested paired Box and Spill against the same Tampa 2 look on both high school hashes. Tests cover a wide corner, a blocked corner, force with outside leverage through contact, a called alley role and help that cannot reach the lane. Will holds the cutback during the bounce. Two archived run-fit v4 replays keep their original film. Independent coach grades are pending. [Counter Box and Spill review](README.md#review-box-and-spill-on-counter)

Run-fit v6 takes the scraper over the front before he turns to the QB, lets a free scraper fold after a confirmed give, and keeps a Pistol keeper on his drawn path. Tested paired give and keep looks on both high school hashes, a left-side Odd exchange, a blocked scraper, an explicit force assignment and six archived run-fit v5 replays. Independent coach grades are pending. [Read Option scrape review](README.md#review-the-scrape-exchange)

Run-fit v7 keeps box defenders in their gap and cutback fits through the automatic jet bump. Tested force and pursuit on GT Counter and Duo on both high school hashes, with hold, set-shift and explicit-assignment controls. Four archived run-fit v6 replays keep their original film. Independent coach grades are pending. [Jet motion run-fit review](README.md#review-run-fits-against-jet-motion)

Blocking v6 lets a blocker take a defender who leaves his blitz delay on a run key. It checks the actual turn for a lead blocker tied up by delayed pressure, including after contact changes. Tested Wing Power and Fullback Insert Zone on both high school hashes, an immediate rush, a reachable turn and a pass that keeps its delay. Four archived blocking v5 replays keep their original film. Independent coach grades are pending. [Delayed run-fit review](README.md#review-lead-blocks-against-delayed-pressure)

Blocking v7 keeps the guard on a stunt penetrator until the free tackle is in range. O-line review shows the setup for the looping end and the actual pickup. Tested the same T/E stunt on both high school hashes, a wider drawn tackle set and one-on-one blocks that can exchange the stunt. Two archived blocking v6 films keep their original replays. Independent coach grades are pending. [Stunt pickup review](README.md#review-a-tackle-end-stunt)

Blocking v8 keeps a checking back available for visible, reachable late pressure and lets him release when the lane clears. Tested a paired safety rush and drop, a guard who can pick up his threat, a back without a release route, and a green dog who keys the back until contact. Four archived blocking v7 replays keep their original film. Independent coach grades are pending. [Check-release review](README.md#review-rb-check-release)

Run-fit v8 places the weak safety in the 4–3 Under Box alley or on 3–4 Under Spill force against two attached tight ends. Tested both D edges, the backside cutback, the open C gap in the Spill look, a detached tight end, coach overrides and a set shift. Four archived run-fit v7 replays keep their original film. Independent coach grades are pending. [Two-tight-end review](README.md#review-run-fits-against-two-tight-ends)

Run-fit v9 holds the cutback until the runner reaches his fit or clears the fit depth. Force and cutback defenders build speed from their current motion when they pursue. Tested Pin-and-Pull Left and Toss Crack on both high school hashes, a sharp change in pursuit direction, and four archived run-fit v8 films. Independent coach grades are pending. [Pursuit review](README.md#review-the-turn-from-run-fit-to-pursuit)

Run-fit v10 tests whether a force defender can regain outside leverage after shedding a block. Tested a back turning up, a wider runner who beats the reset, a free edge and an explicit spill job. The six Toss Crack reps cover both high school hashes and keep six archived run-fit v9 films compatible. Independent coach grades are pending. [Force recovery review](README.md#review-force-after-a-block-shed)

Run-fit v11 lets reachable alley help take force on a pitch or wide zone when the primary is blocked and inside the lane. Tested the move, actual arrival, deep help, a cut back inside, a second block, inside pursuit after the shed and a called alley hold. Six archived run-fit v10 replays keep their original film. Independent coach grades are pending. [Perimeter support review](README.md#review-alley-support-on-the-perimeter)

BB-FI-02A · Experimental run-fit v12. Tested pursuit continuity after a cut inside, reachable and missed shoulder recovery, actual replacement leverage, two HS hashes and saved v11 film. The default remains v11. Independent coach review, physical device timing and parameter calibration are open. Before widening scope, grade the seven reps and check the longer stretch play against the tape. [Progress, tests and timing](docs/football-intelligence/BB-FI-02A.md) · [Coach walkthrough](README.md#compare-pursuit-and-force-recovery)

## 4. Professional coaching tools

**Priority 2 · Partially implemented.** The existing opponent-look workflow includes matched Game Plan comparisons, cue and film pins, script reuse with new scout looks, import review, one-card Field view and portable print packs. Keep the weekly path direct and measure it with coordinators.

- Refine practice preparation, report layouts, professional print and assistive reading. Build from the original rep numbers, reviewable workbook sheets, scan/PDF source rows, mapped calls and corrections. Test common coach files with missing values, hard-to-read photos and repeated names. Preserve the original source information and review uncertain matches.
- Extend the synthetic man-coverage traits and staff edge terms only after coach review, using stable role IDs and saved rule revisions from milestone 2. Work toward portable teaching notes and useful stepping controls on exports. Confirm that a coach can compare a look, identify a responsibility and hand an assistant the install in the first session.

### Scheme Lab

**Priority 2 · Planned.** Extend the current comparison worker, shared setup and seed pipeline, Game Plan and Run Lab. Use `simulation.js`, `analysis.js`, `analysis-worker.js`, `analysis-jobs.js` and `run-lab.js` through their current entry points. Profile single snaps and headless batches before adding analysis load. [Batch and engine boundaries](docs/ARCHITECTURE.md#execution-and-performance)

1. Generalize one existing matched comparison into a repeatable table for one offensive play versus multiple fronts, coverages and pressures, or one defense versus several offensive concepts. Offer a single snap with film and a batch comparison without pre-rendering every snap. Record setup, rule version, seed set, field situation and sample size.
2. Add variants for protection adjustments, player attributes and coach rule presets. Reuse the same seeds and situations across variants. Save the inputs needed to reproduce a result and open its specific snap in Film.
3. Define pressure and sack frequency, open receiver opportunities, missed blocks, assignment breakdowns and simulated yards with explicit denominators and timing thresholds. Link comparisons to the assignment event or conflict that produced the finding, where the trace supports it. Label every result as **modeled** and present sample counts and uncertainty.
4. Verify identical inputs reproduce identical findings across worker and fallback paths, paired seeds stay paired, and summaries agree with a sample of individually inspected snaps.

### Analyze Play

**Priority 2 · Planned.** Extend Film and assignment overlays from structured state and decision events. Inspect one player at one frame and show the original assignment, current responsibility, observed read or trigger, decision and reason. Link each change to its timestamp and resume the current frame’s responsibilities when scrubbing.

- Start with a missed pressure pickup and a coverage exchange that already have regression fixtures. Expand to unaccounted-for rushers, overloads, missing or conflicting blocks, uncovered gaps, run-fit failures, coverage and leverage breakdowns, potential hot answers, and route timing or spacing conflicts.
- Label each finding as a rule violation, a potential vulnerability, or an intentional coaching choice. For example, an intentionally unblocked apex on an RPO is the read. Show the relevant players, assignments, frame and call rule. Mark unavailable evidence as unknown.
- Link a Scheme Lab summary to this trace. Test clean plays and intentional exceptions alongside failure fixtures. Keep original saved film and explanation event versions readable. Compare coach labels against model findings before expanding them into automated advice.

## 5. Playbook creation and management

**Priority 2 · Partially implemented.** Portable tags, combined Playbook filters, Game Plan repair and full-workspace export and restore are available. Extend current records with scope by formation, season, install and opponent, bulk editing, faster search and explicit handling of missing or changed dependencies. Make formation and play templates easier to reuse and switch using current stock and saved data.

- Test current and legacy Draft, Drive, Playbook and Practice imports, large libraries, conflicts, duplicates, corruption, quota failures and rollback. A coach migrating a season can restore a copy while preserving newer records.
- Keep undo and redo through current board actions. Decide whether edit history across sessions pays for its storage and recovery complexity after observing coach use.

## 6. Interface and touchscreen optimization

**Priority 2 · Partially implemented.** The board already opens wide with compact selectors, an on-demand inspector, optional tools and defensive assignment overlays. Use touch, pointer and keyboard tests to improve drawing, pan and zoom, path edits, formation changes, frame stepping and reliable undo and redo.

- Test Apple Pencil and finger input on physical iPad Safari. Verify hit targets, scroll and zoom behavior, capture during drags, legible overlays, contrast, focus and labeled equivalents for key canvas information. Measure tap-to-paint and frame time on reference hardware, aiming for the existing 16.7 ms drawing budget.
- Consider a Quick Coach view for common draw, import and print actions and an Advanced Coordinator view for simulations, protections and diagnostics. Use shared records and existing controls. Compare task time and discoverability with real coaches before adding a mode switch.
- Keep the headless engine separate from drawing and UI state. Extract current board input, viewport and play actions incrementally, with geometry and playback parity checks at each boundary.
- Preserve offline files and keep responsive browser and print checks for phone, tablet and desktop. Keep manual device results distinct from emulation.

## 7. Team accounts and cloud storage

**Priority 3 · Planned.** Start with versioned structured records and a repository adapter over local data. Keep the existing offline drawing, simulations and staff exports. After pilot and schema evidence, design secure cloud storage and cross-device sync for personal coaching vaults, team playbooks and school ownership, with revision history, automatic backups and visible conflict resolution.

- Define identity, membership and explicit owner, coordinator, staff and viewer privileges. Scope every record, query, reference and export to its authenticated person, team or school. Keep copied snapshots distinct from editing rights.
- Plan local offline edits and retryable sync, migrations from browser storage, conflict recovery, scoped exports, account deletion and school-defined retention. Test backup restores and avoid destroying archived film as part of migration.
- Test isolation and revocation for each record and role, concurrent and offline edits, migration and rollback, restore drills and load with synthetic teams. Choose infrastructure after the requirements and scale are known. Obtain owner approval before paid services or third-party costs.

## 8. Coach and player collaboration

**Priority 3 · Planned.** Add staff workspaces, scoped read-only installs, private revocable links, acknowledgments or comments, and a visible revision history after team authorization. Enforce current access on every shared link and show which revision staff and players are viewing. Standalone exported files are portable copies. Verify invites, expired links, role changes, revocation, conflicts and mobile and offline receiving flows.

### Player Academy

**Priority 3 · Planned.** Start with a position-specific install from actual coach-approved playbook records. Show animated plays, individual responsibilities, formation and coverage recognition, QB progression exercises, offensive line protection and defensive run-fit exercises. Add coach-authored quizzes and useful study progress after validating the learning flow.

Student rollout is blocked on the team access gates and a school-approved minors and data policy. Define consent or school authorization, data minimization, scoped staff visibility, retention and deletion with appropriate advisors. Validate age-appropriate access with synthetic accounts before real player data.

## 9. Subscription billing and account management

**Future · Planned.** Validate willingness to pay, school purchase orders and invoicing, renewals, receipts, cancellation, team administration and ownership transfer. Plan hosted payment surfaces after recurring use, roles, offboarding, retention and support are understood. Verify signed events, duplicate or unordered delivery, entitlements and reconciliation in a sandbox. The owner must authorize live billing and paid services.

## 10. Security, reliability and commercial launch

**Future · Blocked on launch gates.** Complete independent account and tenant isolation review, privacy and accessibility checks, restore and rollback drills, data retention and deletion procedures, incident response, telemetry limits, school operating approval and support ownership. Test revocation, availability, recovery, regression coverage and the device flows before expanding public access. [OWASP ASVS](https://owasp.org/projects/asvs/)

### Future product considerations

Revisit after football accuracy, real-device usability and recurring coach use are established.

- Context-aware AI football assistance and AI-assisted creation or validation with coach review, explicit data boundaries and explanations grounded in the same versioned play data.
- Opponent tendencies from approved charted data, with observed sample counts. Extend the existing Game Plan and protect the distinction between charted and modeled results.
- Original, coach-reviewed starter installs extending the existing stock library, guided in-product onboarding, and school branding.
- A separate public, no-login interactive demo using synthetic plays, plus approved shareable simulation clips. Use existing teaching exports and scoped sharing controls where appropriate.

## Commercial validation

Use a small pilot of independent high school staffs completing their real weekly workflow. Keep the initial files synthetic or staff-approved. Observe at least one opponent look through compare, explain, pin, import or reuse, print and assistant handoff. Test current tools against the coach’s usual prep process on comparable material.

| Measure | Collect |
| --- | --- |
| Practice prep and drawing speed | Time from source script to assistant-ready pack, and time to draw or edit a representative call. Record baseline, retries and help. |
| Import ease | Accepted rows, corrected rows, missing or mismatched calls, source type, time to resolve, and whether the coach trusts the result. |
| Simulation accuracy | Independent assignment and timing grades on versioned scenarios, unresolved disagreements, and which discrepancies block teaching use. |
| Printing and reliability | Correct reps, dimensions and readability on paper, successful iPad and offline handoffs, lost-work incidents, failed previews or imports, and recovery time. |
| Weekly use and willingness to pay | Exports or field use by staff, repeat installs over four weeks, prep time saved, buyer or approver, school purchase process and priced intent. |

The commercial plan proposes first-install, repeat-use and priced-intent thresholds for a pilot. Log actual results before expanding staff infrastructure, player access or billing. [Pilot and pricing hypotheses](docs/COMMERCIAL_PLAN.md#pilot-and-onboarding)

## Next development queue

1. Finish the device and paper validation for the current period pack. Reproduce and retest any reported failures. Keep the combined branch reviewable.
2. Have independent high school coaches grade the eight mirrored Trips and Bunch practice replays. Use their findings to select one follow-up scenario in milestones 1–3. [Coach review pack and grading guide](docs/TRIPS_BUNCH_COVERAGE.md#review-both-hashes-with-a-coach)
3. Rehearse weekly import, comparison and staff handoff on a coach’s next opponent. Use actual prep time and errors to choose the first narrow Scheme Lab, Analyze Play or usability slice.
4. Prototype shared record and permission boundaries after the local schema and pilot data rules are stable.
